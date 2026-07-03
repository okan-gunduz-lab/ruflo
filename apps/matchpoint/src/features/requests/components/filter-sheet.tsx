'use client';

import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import { Chip } from '@/components/ui/segmented';
import { useFilterStore } from '@/stores/filter-store';
import { JAHRGAENGE, LIGEN, BUNDESLAENDER, SURFACES } from '@/lib/constants';

export function FilterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const f = useFilterStore();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filter"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => f.reset()}>
            Zurücksetzen
          </Button>
          <Button onClick={onClose}>Anzeigen</Button>
        </div>
      }
    >
      <div className="space-y-5 pb-2">
        <Field label="Jahrgang">
          <Select value={f.jahrgang ?? ''} onChange={(e) => f.set('jahrgang', e.target.value || null)}>
            <option value="">Alle</option>
            {JAHRGAENGE.map((j) => (
              <option key={j} value={j}>{j}</option>
            ))}
          </Select>
        </Field>

        <Field label="Liga">
          <Select value={f.liga ?? ''} onChange={(e) => f.set('liga', e.target.value || null)}>
            <option value="">Alle</option>
            {LIGEN.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </Select>
        </Field>

        <Field label="Bundesland">
          <Select value={f.bundesland ?? ''} onChange={(e) => f.set('bundesland', e.target.value || null)}>
            <option value="">Alle</option>
            {BUNDESLAENDER.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Von">
            <Input type="date" value={f.date_from ?? ''} onChange={(e) => f.set('date_from', e.target.value || null)} />
          </Field>
          <Field label="Bis">
            <Input type="date" value={f.date_to ?? ''} onChange={(e) => f.set('date_to', e.target.value || null)} />
          </Field>
        </div>

        <div>
          <span className="mb-2 block text-sm font-semibold text-ink-800">Platzart</span>
          <div className="flex flex-wrap gap-2">
            {SURFACES.map((s) => (
              <Chip
                key={s.value}
                active={f.surface === s.value}
                onClick={() => f.set('surface', f.surface === s.value ? null : s.value)}
              >
                {s.emoji} {s.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-sm font-semibold text-ink-800">Heim / Auswärts</span>
          <div className="flex flex-wrap gap-2">
            <Chip active={f.home_away === 'heim'} onClick={() => f.set('home_away', f.home_away === 'heim' ? null : 'heim')}>
              Heimspiel gesucht
            </Chip>
            <Chip active={f.home_away === 'auswaerts'} onClick={() => f.set('home_away', f.home_away === 'auswaerts' ? null : 'auswaerts')}>
              Auswärts gesucht
            </Chip>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
