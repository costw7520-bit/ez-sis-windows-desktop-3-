import React, { useState } from 'react';
import { Lock, Search, Save } from 'lucide-react';
import { t } from '../data/i18n';
import type { HealthSpecialNeeds, Language, SchoolConfig, SISDatabase } from '../types/sis';
import { getStudentDisplayName } from '../utils/calculations';

interface HealthViewProps {
  lang: Language;
  db: SISDatabase;
  school: SchoolConfig;
  onUpdateHealth: (record: HealthSpecialNeeds) => void;
  onLock: () => void;
}

export const HealthView: React.FC<HealthViewProps> = ({
  lang,
  db,
  school,
  onUpdateHealth,
  onLock,
}) => {
  const dict = t(lang);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<HealthSpecialNeeds | null>(null);

  const schoolStudents = db.students.filter((s) => s.school_id === school.school_id);
  const filtered = schoolStudents.filter((st) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      st.first_name.toLowerCase().includes(q) ||
      st.father_name.toLowerCase().includes(q) ||
      st.grandfather_name.toLowerCase().includes(q) ||
      (st.first_name_am || '').toLowerCase().includes(q) ||
      (st.father_name_am || '').toLowerCase().includes(q) ||
      (st.grandfather_name_am || '').toLowerCase().includes(q) ||
      st.student_id.toLowerCase().includes(q)
    );
  });

  const startEdit = (studentId: string) => {
    const existing = db.health_special_needs.find((h) => h.student_id === studentId) || {
      health_id: `HLT-${studentId}`,
      student_id: studentId,
      blood_group: 'O+',
      allergies: 'None',
      chronic_conditions: 'None',
      disability_status: 'None' as const,
      disability_type: 'N/A',
      special_educational_needs: 'None',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      emergency_contact_relationship: 'Parent',
      medical_notes: '',
    };
    setEditingId(studentId);
    setDraft(existing);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    onUpdateHealth(draft);
    setEditingId(null);
    setDraft(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-black text-[#000000]">{dict.health.title}</h2>
          <p className="text-xs sm:text-sm font-extrabold text-[#4B5563]">
            {school.name_en} · Protected Part 6 Records (10 Fields)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="relative w-full sm:w-auto min-w-0 sm:min-w-[220px]">
            <Search className="w-4 h-4 text-[#4B5563] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search student..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
            />
          </div>
          <button
            type="button"
            onClick={onLock}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#E5E7EB] text-[#000000] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{dict.health.lockModule}</span>
          </button>
        </div>
      </div>

      {editingId && draft && (
        <form
          onSubmit={handleSave}
          className="bg-[#FFFFFF] border-4 border-[#060E22] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b-2 border-[#000000] pb-2">
            <h3 className="text-lg font-black text-[#060E22]">
              Update Health Record: {editingId}
            </h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="px-3 py-1.5 border-2 border-[#000000] rounded-lg text-xs font-black cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.bloodGroup}</label>
              <input
                value={draft.blood_group}
                onChange={(e) => setDraft({ ...draft, blood_group: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.allergies}</label>
              <input
                value={draft.allergies}
                onChange={(e) => setDraft({ ...draft, allergies: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.chronicConditions}</label>
              <input
                value={draft.chronic_conditions}
                onChange={(e) => setDraft({ ...draft, chronic_conditions: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.disabilityStatus}</label>
              <select
                value={draft.disability_status}
                onChange={(e) => setDraft({ ...draft, disability_status: e.target.value as 'None' | 'Yes' })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              >
                <option value="None">None</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.disabilityType}</label>
              <input
                value={draft.disability_type}
                onChange={(e) => setDraft({ ...draft, disability_type: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.specialNeeds}</label>
              <input
                value={draft.special_educational_needs}
                onChange={(e) => setDraft({ ...draft, special_educational_needs: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.emergencyName}</label>
              <input
                value={draft.emergency_contact_name}
                onChange={(e) => setDraft({ ...draft, emergency_contact_name: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.emergencyPhone}</label>
              <input
                value={draft.emergency_contact_phone}
                onChange={(e) => setDraft({ ...draft, emergency_contact_phone: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">{dict.health.emergencyRel}</label>
              <input
                value={draft.emergency_contact_relationship}
                onChange={(e) => setDraft({ ...draft, emergency_contact_relationship: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-black mb-1">{dict.health.medicalNotes}</label>
              <input
                value={draft.medical_notes}
                onChange={(e) => setDraft({ ...draft, medical_notes: e.target.value })}
                className="w-full px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-sm font-black cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Health Record</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((st) => {
          const h = db.health_special_needs.find((rec) => rec.student_id === st.student_id);
          const dn = getStudentDisplayName(st, lang, false);
          return (
            <div key={st.student_id} className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-4 space-y-2">
              <div className="flex items-start justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                <div>
                  <h3 className="text-base font-black text-[#000000]">
                    {dn.primary}
                  </h3>
                  {dn.secondary && (
                    <p className="text-xs font-extrabold text-[#060E22]">{dn.secondary}</p>
                  )}
                  <p className="text-xs font-mono-num text-[#4B5563]">
                    {st.student_id} · {st.grade}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startEdit(st.student_id)}
                  className="px-3 py-1.5 min-h-[36px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
                >
                  Edit Health
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <p><strong>Blood:</strong> {h?.blood_group || '-'}</p>
                <p><strong>Allergies:</strong> {h?.allergies || 'None'}</p>
                <p><strong>Disability:</strong> {h?.disability_status || 'None'} ({h?.disability_type || 'N/A'})</p>
                <p><strong>Special Needs:</strong> {h?.special_educational_needs || 'None'}</p>
                <p className="col-span-2">
                  <strong>Emergency:</strong> {h?.emergency_contact_name || '-'} ({h?.emergency_contact_relationship || '-'}) ·{' '}
                  <span className="font-mono-num">{h?.emergency_contact_phone || '-'}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
