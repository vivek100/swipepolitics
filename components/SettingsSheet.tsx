import React, { useState, useEffect, useMemo } from 'react';
import { Sheet, Button, Switch } from './ui';
import MockApi from '../services/mockApi';
import { UserSettings, SettingsMeta, PerspectiveMode, BothFormat } from '../types';

interface SettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsChanged: () => void;
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({ isOpen, onClose, onSettingsChanged }) => {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [meta, setMeta] = useState<SettingsMeta | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;

    (async () => {
      setLoading(true);
      const sid = MockApi.getSessionId();

      const [s, m] = await Promise.all([
        MockApi.getSettings(sid),
        MockApi.getSettingsMeta(sid),
      ]);

      if (!mounted) return;
      setSettings(s);
      setMeta(m);
      setLoading(false);
    })();

    return () => {
      mounted = false;
    };
  }, [isOpen]);

  const electionsForArea = useMemo(() => {
    if (!meta || !settings) return [];
    return meta.elections.filter(e => e.areaId === settings.areaId);
  }, [meta, settings]);

  const candidatesForElection = useMemo(() => {
    if (!meta || !settings) return [];
    return meta.candidates.filter(c => c.electionId === settings.electionId);
  }, [meta, settings]);

  const ballotsForElection = useMemo(() => {
    if (!meta || !settings) return [];
    return meta.ballots.filter(b => b.electionId === settings.electionId);
  }, [meta, settings]);

  const toggleId = (key: 'selectedCandidateIds' | 'selectedBallotIds' | 'selectedIssueTags', id: string) => {
    if (!settings) return;
    const current = settings[key];
    const updated = current.includes(id) ? current.filter(x => x !== id) : [...current, id];
    setSettings({ ...settings, [key]: updated });
  };

  const setArea = (areaId: string) => {
    if (!settings || !meta) return;
    // reset election + selections when area changes
    const firstElection = meta.elections.find(e => e.areaId === areaId)?.id || '';
    setSettings({
      ...settings,
      areaId,
      electionId: firstElection,
      selectedCandidateIds: [],
      selectedBallotIds: [],
      selectedIssueTags: [],
    });
  };

  const setElection = (electionId: string) => {
    if (!settings) return;
    // reset selections when election changes
    setSettings({
      ...settings,
      electionId,
      selectedCandidateIds: [],
      selectedBallotIds: [],
    });
  };

  const handleSave = async () => {
    if (!settings) return;
    setLoading(true);
    const sid = MockApi.getSessionId();
    await MockApi.updateSettings(sid, settings);
    setLoading(false);
    onSettingsChanged();
    onClose();
  };

  if (!settings && loading) return null;

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Tune your feed">
      <div className="space-y-6 pb-20">

        {/* Area */}
        <div>
          <h3 className="text-sm font-medium text-zinc-400 mb-3">Area</h3>
          <div className="grid grid-cols-2 gap-2">
            {(meta?.areas || []).map(a => (
              <div
                key={a.id}
                onClick={() => setArea(a.id)}
                className={`p-3 rounded-lg border text-sm font-medium cursor-pointer transition-all ${
                  settings?.areaId === a.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {a.label}
              </div>
            ))}
          </div>
        </div>

        {/* Election */}
        <div>
          <h3 className="text-sm font-medium text-zinc-400 mb-3">Election</h3>
          <div className="space-y-2">
            {electionsForArea.map(e => (
              <div
                key={e.id}
                onClick={() => setElection(e.id)}
                className={`p-3 rounded-lg border text-sm font-medium cursor-pointer transition-all ${
                  settings?.electionId === e.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {e.label}
              </div>
            ))}
            {electionsForArea.length === 0 && (
              <div className="text-xs text-zinc-500">No elections available for this area (mock).</div>
            )}
          </div>
        </div>

        {/* What to follow */}
        <div>
          <h3 className="text-sm font-medium text-zinc-400 mb-3">Follow</h3>

          {/* Candidates */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-medium text-zinc-300">Candidates</div>
              <div className="text-xs text-zinc-500">{settings?.selectedCandidateIds.length || 0} selected</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {candidatesForElection.map(c => (
                <div
                  key={c.id}
                  onClick={() => toggleId('selectedCandidateIds', c.id)}
                  className={`p-3 rounded-lg border text-sm font-medium cursor-pointer transition-all ${
                    settings?.selectedCandidateIds.includes(c.id)
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  <div className="leading-tight">{c.name}</div>
                  {c.party ? <div className="text-xs text-zinc-500 mt-1">{c.party}</div> : null}
                </div>
              ))}
            </div>
          </div>

          {/* Ballot points */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-medium text-zinc-300">Ballot measures</div>
              <div className="text-xs text-zinc-500">{settings?.selectedBallotIds.length || 0} selected</div>
            </div>
            <div className="space-y-2">
              {ballotsForElection.map(b => (
                <div
                  key={b.id}
                  onClick={() => toggleId('selectedBallotIds', b.id)}
                  className={`p-3 rounded-lg border text-sm font-medium cursor-pointer transition-all ${
                    settings?.selectedBallotIds.includes(b.id)
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {b.title}
                </div>
              ))}
            </div>
          </div>

          {/* Issues / promises */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-medium text-zinc-300">Issues / promises</div>
              <div className="text-xs text-zinc-500">{settings?.selectedIssueTags.length || 0} selected</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(meta?.issues || []).map(i => (
                <div
                  key={i.id}
                  onClick={() => toggleId('selectedIssueTags', i.id)}
                  className={`p-3 rounded-lg border text-sm font-medium cursor-pointer transition-all ${
                    settings?.selectedIssueTags.includes(i.id)
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {i.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Perspective */}
        <div>
          <h3 className="text-sm font-medium text-zinc-400 mb-3">Perspective</h3>
          <div className="flex bg-zinc-900 p-1 rounded-lg">
            {(['pro', 'con', 'both'] as PerspectiveMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setSettings(s => s ? ({ ...s, perspective: mode }) : null)}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                  settings?.perspective === mode ? 'bg-zinc-700 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {mode === 'pro' ? 'Pro' : mode === 'con' ? 'Con' : 'Both'}
              </button>
            ))}
          </div>

          {settings?.perspective === 'both' && (
            <div className="mt-3">
              <div className="text-xs text-zinc-500 mb-2">When showing both sides</div>
              <div className="flex bg-zinc-900 p-1 rounded-lg">
                {(['same_video', 'separate'] as BothFormat[]).map(f => (
                  <button
                    key={f}
                    onClick={() => setSettings(s => s ? ({ ...s, bothFormat: f }) : null)}
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                      settings?.bothFormat === f ? 'bg-zinc-700 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {f === 'same_video' ? 'Same video' : 'Separate videos'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Evidence + level */}
        <div>
          <h3 className="text-sm font-medium text-zinc-400 mb-3">Format</h3>
          <div className="flex bg-zinc-900 p-1 rounded-lg mb-3">
            {(['Simple', 'Detailed'] as const).map(level => (
              <button
                key={level}
                onClick={() => setSettings(s => s ? ({ ...s, level }) : null)}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                  settings?.level === level ? 'bg-zinc-700 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <Switch
            label="Include data / citations overlays"
            checked={settings?.includeEvidence || false}
            onCheckedChange={(c) => setSettings(s => s ? ({ ...s, includeEvidence: c }) : null)}
          />
        </div>

        {/* Social toggles */}
        <div className="space-y-2">
          <Switch
            label="Show Social Scores"
            checked={settings?.showSocialScore || false}
            onCheckedChange={(c) => setSettings(s => s ? ({ ...s, showSocialScore: c }) : null)}
          />
          <Switch
            label="Enable Comments"
            checked={settings?.enableComments || false}
            onCheckedChange={(c) => setSettings(s => s ? ({ ...s, enableComments: c }) : null)}
          />
        </div>

        <Button className="w-full" onClick={handleSave} disabled={loading}>
          {loading ? 'Saving...' : 'Apply Changes'}
        </Button>
      </div>
    </Sheet>
  );
};