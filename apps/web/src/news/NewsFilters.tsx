import { useState } from 'react';
import { countryLabels, topicLabels, NewsFilters as Filters } from '@folio/shared';
import type { z } from 'zod';
import { Button } from '../design-system/primitives';
type Selection = z.infer<typeof Filters>;
export function NewsFilters({
  value,
  pending,
  onApply,
}: {
  value: Selection;
  pending: boolean;
  onApply: (value: Selection) => void;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <details className="news-filter-panel">
      <summary className="type-compact">
        Country and topic filters · {value.countries.length + value.topics.length} selected
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onApply(draft);
        }}
      >
        <p className="type-caption text-secondary">
          Country means the market the story concerns, not the publisher’s home. Match any selection
          within a group and both groups together. Unknown stays explicit. A filter does not add
          source coverage.
        </p>
        <div className="news-filter-groups">
          {(['countries', 'topics'] as const).map((group) => (
            <fieldset key={group} disabled={pending}>
              <legend className="type-compact">
                {group === 'countries' ? 'Countries / markets' : 'Topics'}
              </legend>
              {Object.entries(group === 'countries' ? countryLabels : topicLabels).map(
                ([id, label]) => (
                  <label className="news-filter-choice type-compact" key={id}>
                    <input
                      type="checkbox"
                      checked={(draft[group] as string[]).includes(id)}
                      onChange={(e) =>
                        setDraft(
                          Filters.parse({
                            ...draft,
                            [group]: e.target.checked
                              ? [...draft[group], id].sort()
                              : draft[group].filter((v) => v !== id),
                          }),
                        )
                      }
                    />
                    {label}
                  </label>
                ),
              )}
            </fieldset>
          ))}
        </div>
        <div className="news-views">
          <Button type="submit" disabled={pending} state={pending ? 'Disabled' : 'Default'}>
            Apply filters
          </Button>
          <Button
            type="button"
            disabled={pending}
            state={pending ? 'Disabled' : 'Default'}
            onClick={() => {
              const empty = Filters.parse({});
              setDraft(empty);
              onApply(empty);
            }}
          >
            Clear filters
          </Button>
        </div>
      </form>
    </details>
  );
}
