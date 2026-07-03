'use client';

import { use, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircleIcon, XCircleIcon, QuestionMarkCircleIcon, MapPinIcon, CalendarDaysIcon, ClockIcon } from '@heroicons/react/24/solid';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { BrandMark } from '@/features/auth/components/brand-mark';
import { formatDateLong, formatTime } from '@/lib/utils';
import type { AvailabilityTokenData, AvailabilityAnswer } from '@/types';

const OPTIONS: { value: AvailabilityAnswer; label: string; icon: typeof CheckCircleIcon; color: string; ring: string }[] = [
  { value: 'dabei', label: 'Dabei', icon: CheckCircleIcon, color: 'text-brand-500', ring: 'ring-brand-500 bg-brand-50' },
  { value: 'nicht_dabei', label: 'Nicht dabei', icon: XCircleIcon, color: 'text-red-500', ring: 'ring-red-500 bg-red-50' },
  { value: 'vielleicht', label: 'Vielleicht', icon: QuestionMarkCircleIcon, color: 'text-amber-500', ring: 'ring-amber-500 bg-amber-50' },
];

export default function PlayerTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const supabase = getSupabaseBrowserClient();

  const [data, setData] = useState<AvailabilityTokenData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [choice, setChoice] = useState<AvailabilityAnswer | null>(null);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: res, error: err } = await supabase.rpc('get_availability_by_token', { p_token: token });
      if (err || !res) {
        setError('Dieser Link ist ungültig oder abgelaufen.');
      } else {
        const d = res as AvailabilityTokenData;
        setData(d);
        if (d.answer.status !== 'offen') {
          setChoice(d.answer.status);
          setComment(d.answer.comment ?? '');
        }
      }
      setLoading(false);
    })();
  }, [supabase, token]);

  async function submit() {
    if (!choice) return;
    setSaving(true);
    const { error: err } = await supabase.rpc('submit_availability', {
      p_token: token,
      p_status: choice,
      p_comment: comment || null,
    });
    setSaving(false);
    if (!err) setSaved(true);
    else setError('Speichern fehlgeschlagen. Bitte erneut versuchen.');
  }

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-500" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <BrandMark />
        <p className="mt-8 text-ink-600">{error}</p>
      </div>
    );
  }

  const r = data!.request;
  const hasInfo = r.meeting_point || r.meeting_time || r.kit_color || r.bring_along || r.cabin_info;

  return (
    <div className="min-h-[100dvh] bg-ink-50 px-5 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="flex justify-center">
        <BrandMark tagline={false} />
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mt-6 max-w-app space-y-4">
        <div className="rounded-3xl bg-white p-5 shadow-card">
          <p className="text-sm font-semibold text-brand-600">{data!.team}</p>
          <h1 className="mt-1 text-xl font-extrabold text-ink-900">
            Hallo {data!.player.first_name}! Bist du dabei?
          </h1>
          <div className="mt-4 space-y-2 text-sm text-ink-700">
            <span className="flex items-center gap-2">
              <CalendarDaysIcon className="h-5 w-5 text-brand-500" /> {formatDateLong(data!.match.match_date)}
            </span>
            {data!.match.kickoff_time && (
              <span className="flex items-center gap-2">
                <ClockIcon className="h-5 w-5 text-brand-500" /> {formatTime(data!.match.kickoff_time)} Uhr
              </span>
            )}
            {data!.match.address && (
              <span className="flex items-center gap-2">
                <MapPinIcon className="h-5 w-5 text-brand-500" /> {data!.match.address}
              </span>
            )}
          </div>
          {r.message && <p className="mt-3 rounded-2xl bg-ink-50 p-3 text-sm text-ink-600">{r.message}</p>}
        </div>

        {saved ? (
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-3xl bg-white p-8 text-center shadow-card">
            <CheckCircleIcon className="mx-auto h-14 w-14 text-brand-500" />
            <h2 className="mt-3 text-lg font-bold text-ink-900">Danke!</h2>
            <p className="mt-1 text-sm text-ink-500">
              Deine Rückmeldung „{OPTIONS.find((o) => o.value === choice)?.label}“ wurde gespeichert.
            </p>
            <button onClick={() => setSaved(false)} className="mt-4 text-sm font-semibold text-brand-600">
              Antwort ändern
            </button>
          </motion.div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setChoice(o.value)}
                  className={`flex flex-col items-center gap-2 rounded-3xl bg-white p-4 shadow-card ring-2 transition-all ${
                    choice === o.value ? o.ring : 'ring-transparent'
                  }`}
                >
                  <o.icon className={`h-9 w-9 ${o.color}`} />
                  <span className="text-xs font-bold text-ink-800">{o.label}</span>
                </button>
              ))}
            </div>

            <Textarea
              placeholder="Kommentar (optional) — z.B. „Bin erst ab Halbzeit da.“"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={300}
            />

            {hasInfo && (
              <div className="rounded-3xl bg-white p-5 shadow-card">
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400">Infos zum Spiel</h3>
                <div className="mt-2 space-y-1.5 text-sm text-ink-700">
                  {r.meeting_time && <p><b>Treffpunkt:</b> {r.meeting_time.slice(0, 5)} Uhr</p>}
                  {r.meeting_point && <p><b>Ort:</b> {r.meeting_point}</p>}
                  {r.kit_color && <p><b>Trikot:</b> {r.kit_color}</p>}
                  {r.bring_along && <p><b>Mitbringen:</b> {r.bring_along}</p>}
                  {r.cabin_info && <p><b>Kabine:</b> {r.cabin_info}</p>}
                </div>
              </div>
            )}

            <Button fullWidth size="lg" disabled={!choice} loading={saving} onClick={submit}>
              Antwort senden
            </Button>
          </>
        )}
      </motion.div>
    </div>
  );
}
