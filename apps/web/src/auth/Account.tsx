import { DeviceList } from './Devices';
import { SoundSettings } from '../domain/AlertSound';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ProfileRequest,
  ProfileResponse,
  GenericResponse,
  ChangePasswordRequest,
  DeleteAccountRequest,
  type Portfolio,
} from '@folio/shared';
import { Button, FormField, ContentState } from '../design-system/primitives';
import { api, request, useAccess } from './client';
import { useSession } from './session';
import { useTheme } from '../state/theme';
import { useActivePortfolio } from '../domain/client';
import { PortfolioControls, NewPortfolio } from '../domain/PortfolioControls';
import { PortfolioManagement } from '../domain/PortfolioManagement';
export function Account() {
  const session = useSession();
  if (session.isPending) return <ContentState loading />;
  if (session.error) return <ContentState>{session.error.message}</ContentState>;
  return <AccountForms user={session.data.user} />;
}
function AccountForms({ user }: { user: z.infer<typeof ProfileResponse>['user'] }) {
  const portfolio = useActivePortfolio();
  const readonly = Boolean(user.demoReadonly);
  const hash = useLocation().hash.slice(1);
  const active = [
    'profile',
    'portfolio-defaults',
    'appearance',
    'notifications',
    'security',
    'data',
  ].includes(hash)
    ? hash
    : 'profile';
  const navigate = useNavigate(),
    client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const profile = useForm<z.infer<typeof ProfileRequest>>({
    resolver: zodResolver(ProfileRequest),
    defaultValues: { name: user.name, timezone: user.timezone, preferences: user.preferences },
  });
  const password = useForm<z.infer<typeof ChangePasswordRequest>>({
    resolver: zodResolver(ChangePasswordRequest),
  });
  const removal = useForm<z.infer<typeof DeleteAccountRequest>>({
    resolver: zodResolver(DeleteAccountRequest),
  });
  const clear = () => {
    useAccess.setState({ token: null, status: 'anonymous' });
    client.clear();
    navigate('/auth/login');
  };
  const save = useMutation({
    mutationFn: (data: z.infer<typeof ProfileRequest>) =>
      api('/me', ProfileResponse, data, 'PATCH'),
    onSuccess: (data) => {
      client.setQueryData(['me'], data);
      profile.reset({
        name: data.user.name,
        timezone: data.user.timezone,
        preferences: data.user.preferences,
      });
      useTheme.getState().setTheme(data.user.preferences.theme);
    },
  });
  const change = useMutation({
    mutationFn: (data: z.infer<typeof ChangePasswordRequest>) =>
      api('/auth/change-password', GenericResponse, data),
    onSuccess: clear,
  });
  const deletion = useMutation({
    mutationFn: (data: z.infer<typeof DeleteAccountRequest>) =>
      api('/me', GenericResponse, data, 'DELETE'),
    onSuccess: clear,
  });
  const logout = useMutation({
    mutationFn: () => api('/auth/logout', GenericResponse, {}),
    onSuccess: clear,
  });
  const download = useMutation({
    mutationFn: async (format: 'json' | 'csv') => {
      const response = await request('/me/export', { format });
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'folio-account.' + format;
      link.click();
      URL.revokeObjectURL(url);
      return 'Account data exported.';
    },
  });
  if (readonly)
    return (
      <>
        <h1 className="settings-title">Settings</h1>
        <ContentState>
          This public demo is read-only. Profile, preferences, credentials, privacy export and
          deletion are unavailable for the shared demo identity.
        </ContentState>
        <Button
          onClick={() =>
            useTheme.getState().setTheme(useTheme.getState().theme === 'dark' ? 'light' : 'dark')
          }
        >
          Switch local display theme
        </Button>
        <Button onClick={() => logout.mutate()} disabled={logout.isPending}>
          Sign out
        </Button>
        {logout.error && <p role="alert">{logout.error.message}</p>}
      </>
    );
  return (
    <>
      <h1 className="settings-title" data-figma="54:517">
        Settings
      </h1>
      <p className="type-caption text-secondary">Your account and preferences.</p>
      <div className="settings-layout" data-page={active}>
        <nav className="settings-menu" aria-label="Account sections">
          <Link to="#profile" aria-current={active === 'profile' ? 'location' : undefined}>
            Profile &amp; Account
          </Link>
          <Link
            to="#portfolio-defaults"
            aria-current={active === 'portfolio-defaults' ? 'location' : undefined}
          >
            Portfolios
          </Link>
          <Link to="#appearance" aria-current={active === 'appearance' ? 'location' : undefined}>
            Appearance
          </Link>
          <Link
            to="#notifications"
            aria-current={active === 'notifications' ? 'location' : undefined}
          >
            Notifications
          </Link>
          <Link to="#security" aria-current={active === 'security' ? 'location' : undefined}>
            Security
          </Link>
          <Link to="#data" aria-current={active === 'data' ? 'location' : undefined}>
            Data &amp; Export
          </Link>
        </nav>
        <div className="settings-content">
          <section id="profile" className="settings-section">
            {active === 'profile' && <h2 className="type-section">Profile &amp; Account</h2>}
            <div className="settings-profile" data-figma="54:535">
              <div className="settings-profile-header">
                <span className="settings-avatar type-section" aria-hidden="true">
                  {user.name
                    .trim()
                    .split(/\s+/)
                    .map((name) => name[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
                <div>
                  <p className="type-body settings-profile-name" title={user.name}>
                    {user.name}
                  </p>
                  <p className="type-caption text-secondary">Personal investment workspace</p>
                </div>
                <Button onClick={() => profile.setFocus('name')}>Edit profile</Button>
              </div>
              <div className="settings-fields">
                <div>
                  <p className="type-caption text-secondary">EMAIL ADDRESS</p>
                  <p className="type-compact">{user.email}</p>
                </div>
                <div>
                  <p className="type-caption text-secondary">ACCOUNT TYPE</p>
                  <p className="type-caption">Verified personal account · INR default</p>
                </div>
              </div>
            </div>
            <form
              onSubmit={profile.handleSubmit((data) => save.mutate(data))}
              className="settings-form"
            >
              <div className="settings-fields">
                <FormField
                  label="Name"
                  autoComplete="name"
                  {...profile.register('name')}
                  error={profile.formState.errors.name?.message}
                />
                <FormField
                  label="Timezone"
                  {...profile.register('timezone')}
                  error={profile.formState.errors.timezone?.message}
                />
              </div>
              <h2 id="appearance" className="type-section">
                Appearance
              </h2>
              <div className="settings-fields">
                <label className="form-field type-caption text-secondary">
                  Interface theme
                  <select
                    {...profile.register('preferences.theme', {
                      onChange: (event: React.ChangeEvent<HTMLSelectElement>) =>
                        useTheme
                          .getState()
                          .setTheme(event.target.value === 'light' ? 'light' : 'dark'),
                    })}
                  >
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                  </select>
                </label>
                <label className="form-field type-caption text-secondary">
                  Number format
                  <select {...profile.register('preferences.numberFormat')}>
                    <option value="indian">Indian</option>
                    <option value="international">International</option>
                  </select>
                </label>
              </div>

              <Button
                kind="Primary"
                type="submit"
                className="settings-save"
                disabled={save.isPending}
              >
                Save changes
              </Button>
              {save.data && !profile.formState.isDirty && (
                <p role="status" className="type-caption text-secondary">
                  Preferences saved.
                </p>
              )}
              {save.error && (
                <p role="alert" className="type-caption text-negative">
                  {save.error.message}
                </p>
              )}
            </form>
          </section>
          <PortfolioDefaults portfolio={portfolio} />
          <section className="settings-section" id="notifications">
            <h2>Notifications</h2>
            <SoundSettings />
            <div className="plan-actions">
              <Link className="auth-link" to="/alerts#inbox">
                Open inbox
              </Link>
              <Link className="auth-link" to="/alerts">
                Manage price alerts
              </Link>
            </div>
          </section>
          <section id="security" className="settings-section">
            <h2 className="type-section">Security</h2>
            <form
              className="settings-form"
              onSubmit={password.handleSubmit((data) => change.mutate(data))}
            >
              <FormField
                label="Current password"
                type="password"
                autoComplete="current-password"
                {...password.register('currentPassword')}
                error={password.formState.errors.currentPassword?.message}
              />
              <FormField
                label="New password"
                type="password"
                autoComplete="new-password"
                {...password.register('password')}
                error={password.formState.errors.password?.message}
              />
              <Button type="submit" disabled={change.isPending}>
                Change password
              </Button>
              {change.error && (
                <p role="alert" className="type-caption text-negative">
                  {change.error.message}
                </p>
              )}
            </form>
            <DeviceList clear={clear} />
            <Button onClick={() => logout.mutate()} disabled={logout.isPending}>
              Sign out
            </Button>
            {logout.error && (
              <p role="alert" className="type-caption text-negative">
                {logout.error.message}
              </p>
            )}
          </section>
          <section id="data" className="settings-section">
            <h2 className="type-section">Data &amp; Export</h2>
            <p className="type-caption text-secondary">
              Export your account and audit data.{' '}
              {portfolio
                ? 'Your owned portfolios, ledger and void records are included.'
                : 'No portfolio data has been recorded.'}
            </p>
            <Button onClick={() => download.mutate('json')} disabled={download.isPending}>
              Export JSON
            </Button>
            <Button onClick={() => download.mutate('csv')} disabled={download.isPending}>
              Export CSV
            </Button>
            {download.data && (
              <p className="type-caption text-secondary" role="status">
                {download.data}
              </p>
            )}
            {download.error && (
              <p role="alert" className="type-caption text-negative">
                {download.error.message}
              </p>
            )}
            <Button kind="Destructive" onClick={() => setConfirm(!confirm)}>
              Delete account
            </Button>
            {confirm && (
              <form
                className="settings-form"
                onSubmit={removal.handleSubmit((data) => deletion.mutate(data))}
              >
                <p className="type-body text-secondary">
                  This permanently removes your account, tokens and account data
                  {portfolio ? ', including your owned portfolios, ledger and void records' : ''}.
                  Enter your password and type DELETE to confirm.
                </p>
                <FormField
                  label="Confirm password"
                  type="password"
                  autoComplete="current-password"
                  {...removal.register('password')}
                  error={
                    removal.formState.errors.password
                      ? 'Enter your current password to delete your account.'
                      : undefined
                  }
                />
                <FormField
                  label="Type DELETE"
                  {...removal.register('confirmation')}
                  error={
                    removal.formState.errors.confirmation
                      ? 'Type DELETE exactly to confirm account deletion.'
                      : undefined
                  }
                />
                <Button kind="Destructive" type="submit" disabled={deletion.isPending}>
                  Permanently delete account
                </Button>
                <Button onClick={() => setConfirm(false)}>Cancel deletion</Button>
                {deletion.error && (
                  <p role="alert" className="type-caption text-negative">
                    {deletion.error.message}
                  </p>
                )}
              </form>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

// Appears only when the real owned portfolio exists; pre-portfolio Phase 2 geometry is unchanged.
function PortfolioDefaults({ portfolio }: { portfolio: Portfolio | undefined }) {
  return (
    <section id="portfolio-defaults" className="settings-section" data-figma="54:50">
      <h2 className="type-section">Portfolios</h2>
      <PortfolioControls settings />
      <NewPortfolio />
      {portfolio && (
        <>
          <div className="settings-fields">
            <FormField label="Portfolio base currency" value={portfolio.baseCurrency} readOnly />
            <FormField label="Portfolio cost basis" value={portfolio.costBasis} readOnly />
          </div>
          <p className="type-caption text-secondary">
            {portfolio.currencyLockedAt
              ? 'Base currency is locked after the first recorded transaction. Historical revaluation is unavailable.'
              : 'Base currency locks after the first recorded transaction.'}{' '}
            FIFO accounting is kept separately for each portfolio.
          </p>
          <PortfolioManagement key={portfolio.id} portfolio={portfolio} />
        </>
      )}
    </section>
  );
}
