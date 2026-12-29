import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Briefcase,
  Calendar,
  Camera,
  FileText,
  Heart,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  genealogyApi,
  type GenealogyNoteItem,
  type PersonItem,
  type RelationshipItem,
} from '../../../services/heritageApi';
import { useToast } from '../../../components/ToastProvider';
import { GlassSelect } from '../../../components/GlassSelect';
import { GlassDatePicker } from '../../../components/GlassDatePicker';
import { lunarStringToSolarIso, solarIsoToLunarString } from '../../../utils/lunarCalendar';

interface PersonDetailModalProps {
  genealogyId: number;
  person: PersonItem;
  allPersons: PersonItem[];
  relationships: RelationshipItem[];
  notes: GenealogyNoteItem[];
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onSelectOtherPerson: (p: PersonItem) => void;
  onUpdated: (updated: PersonItem) => Promise<void>;
  onNotesChanged: () => Promise<void>;
  onRequestDeletePerson: (p: PersonItem) => void;
  onRequestDeleteBranch: (p: PersonItem) => void;
  onRequestDeleteNote: (noteId: number) => void;
  onMerged?: () => Promise<void>;
}

export const PersonDetailModal: React.FC<PersonDetailModalProps> = ({
  genealogyId,
  person,
  allPersons,
  relationships,
  notes,
  canEdit,
  canDelete,
  onClose,
  onSelectOtherPerson,
  onUpdated,
  onNotesChanged,
  onRequestDeletePerson,
  onRequestDeleteBranch,
  onRequestDeleteNote,
}) => {
  const { t } = useTranslation();
  const { push } = useToast();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form fields (cp.giaphadaiviet.vn full traditional profile)
  const [fullName, setFullName] = useState(person.fullName);
  const [alternateName, setAlternateName] = useState(person.alternateName || '');
  const [gender, setGender] = useState<string>(person.gender || 'UNKNOWN');
  const [birthOrder, setBirthOrder] = useState(person.birthOrder ? String(person.birthOrder) : '');
  const [parentType, setParentType] = useState<'BIOLOGICAL' | 'ADOPTED' | 'OUT_OF_WEDLOCK'>('BIOLOGICAL');
  const [living, setLiving] = useState(person.living);
  const [birthDate, setBirthDate] = useState(person.birthDate || '');
  const [lunarBirthDate, setLunarBirthDate] = useState(person.lunarBirthDate || '');
  const [birthPlace, setBirthPlace] = useState(person.birthPlace || '');
  const [deathDate, setDeathDate] = useState(person.deathDate || '');
  const [lunarDeathDate, setLunarDeathDate] = useState(person.lunarDeathDate || '');
  const [deathPlace, setDeathPlace] = useState(person.deathPlace || '');
  const [burialPlace, setBurialPlace] = useState(person.burialPlace || '');
  const [occupation, setOccupation] = useState(person.occupation || '');
  const [phone, setPhone] = useState(person.phone || '');
  const [address, setAddress] = useState(person.address || '');
  const [biography, setBiography] = useState(person.biography || '');

  // Notes & Avatar URL
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [showAvatarUrlBox, setShowAvatarUrlBox] = useState(false);
  const [avatarUrlInput, setAvatarUrlInput] = useState('');

  useEffect(() => {
    setEditing(false);
    setFullName(person.fullName);
    setAlternateName(person.alternateName || '');
    setGender(person.gender || 'UNKNOWN');
    setBirthOrder(person.birthOrder ? String(person.birthOrder) : '');
    const incomingRel = relationships.find((r) => r.relationshipType === 'PARENT' && r.relatedPersonId === person.id);
    const pt = incomingRel?.parentType?.toUpperCase();
    setParentType(pt === 'ADOPTED' || pt === 'OUT_OF_WEDLOCK' ? pt : 'BIOLOGICAL');
    setLiving(person.living);
    setBirthDate(person.birthDate || '');
    setLunarBirthDate(person.lunarBirthDate || '');
    setBirthPlace(person.birthPlace || '');
    setDeathDate(person.deathDate || '');
    setLunarDeathDate(person.lunarDeathDate || '');
    setDeathPlace(person.deathPlace || '');
    setBurialPlace(person.burialPlace || '');
    setOccupation(person.occupation || '');
    setPhone(person.phone || '');
    setAddress(person.address || '');
    setBiography(person.biography || '');
  }, [person]);

  const byId = (id: number) => allPersons.find((x) => x.id === id);
  const parentRels = relationships.filter((r) => r.relationshipType === 'PARENT' && r.relatedPersonId === person.id);
  const parents = parentRels
    .map((r) => byId(r.personId))
    .filter((x): x is PersonItem => !!x);
  const childRels = relationships.filter((r) => r.relationshipType === 'PARENT' && r.personId === person.id);
  const children: Array<{ person: PersonItem; parentType: RelationshipItem['parentType'] }> = childRels
    .map((r) => ({ person: byId(r.relatedPersonId), parentType: r.parentType }))
    .filter((x): x is { person: PersonItem; parentType: RelationshipItem['parentType'] } => x.person !== undefined);
  const currentParentType = parentRels[0]?.parentType?.toUpperCase() || 'BIOLOGICAL';
  const formatParentType = (pt?: string | null) => {
    const u = (pt || 'BIOLOGICAL').toUpperCase();
    if (u === 'ADOPTED') return t('genealogy.childTypeAdopted');
    if (u === 'OUT_OF_WEDLOCK') return t('genealogy.childTypeOutOfWedlock');
    return t('genealogy.childTypeBiological');
  };
  const spouses = relationships
    .filter((r) => r.relationshipType === 'SPOUSE' && (r.personId === person.id || r.relatedPersonId === person.id))
    .map((r) => byId(r.personId === person.id ? r.relatedPersonId : r.personId))
    .filter((x): x is PersonItem => !!x);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      push('error', t('genealogy.validationNameRequired'));
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (birthDate && birthDate > todayIso) {
      push('error', t('genealogy.validationBirthFuture'));
      return;
    }
    if (!living && deathDate && deathDate > todayIso) {
      push('error', t('genealogy.validationDeathFuture'));
      return;
    }
    if (!living && birthDate && deathDate && deathDate < birthDate) {
      push('error', t('genealogy.validationDeathBeforeBirth'));
      return;
    }
    if (birthOrder) {
      const bo = Number(birthOrder);
      if (!Number.isInteger(bo) || bo < 1 || bo > 30) {
        push('error', t('genealogy.validationBirthOrderRange'));
        return;
      }
      if (parents.length > 0) {
        const myParentIds = new Set(parents.map((x) => x.id));
        const siblingIds = new Set(
          relationships
            .filter((r) => r.relationshipType === 'PARENT' && myParentIds.has(r.personId) && r.relatedPersonId !== person.id)
            .map((r) => r.relatedPersonId)
        );
        const dup = allPersons.some((x) => siblingIds.has(x.id) && x.birthOrder === bo);
        if (dup) {
          push('error', t('apiErrors.birthOrderDuplicate', { n: bo }));
          return;
        }
      }
    }
    if (phone.trim() && !/^[0-9+\-\s().]{7,20}$/.test(phone.trim())) {
      push('error', t('genealogy.validationPhoneInvalid'));
      return;
    }
    setSaving(true);
    try {
      const updated = await genealogyApi.updatePerson(genealogyId, person.id, {
        fullName: fullName.trim(),
        alternateName,
        gender,
        birthOrder: birthOrder ? Number(birthOrder) : null,
        living,
        birthDate: birthDate || undefined,
        lunarBirthDate,
        birthPlace,
        deathDate: living ? undefined : deathDate || undefined,
        lunarDeathDate: living ? '' : lunarDeathDate,
        deathPlace: living ? '' : deathPlace,
        burialPlace: living ? '' : burialPlace,
        occupation,
        phone,
        address,
        biography,
        parentType: parents.length > 0 ? parentType : undefined,
      });
      push('success', t('genealogy.personUpdated'));
      setEditing(false);
      await onUpdated(updated);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setSaving(true);
    try {
      const updated = await genealogyApi.uploadPersonAvatar(genealogyId, person.id, file);
      push('success', t('genealogy.personUpdated'));
      await onUpdated(updated);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = avatarUrlInput.trim();
    if (!url) return;
    setSaving(true);
    try {
      const updated = await genealogyApi.setPersonAvatarByUrl(genealogyId, person.id, url);
      push('success', t('genealogy.personUpdated'));
      setShowAvatarUrlBox(false);
      setAvatarUrlInput('');
      await onUpdated(updated);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    try {
      await genealogyApi.addNote(genealogyId, person.id, { title: noteTitle.trim(), content: noteContent.trim() });
      setNoteTitle('');
      setNoteContent('');
      push('success', t('genealogy.noteAdded'));
      await onNotesChanged();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="app-glass-popover max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl p-4 sm:max-h-[90vh] sm:rounded-3xl sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Portrait Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/70 pb-4 dark:border-white/10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div
                className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 ${
                  !person.living
                    ? 'border-slate-400 bg-slate-200 text-slate-600 grayscale dark:bg-slate-800'
                    : person.gender === 'MALE'
                      ? 'border-teal-500/60 bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'border-rose-400/60 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {person.avatarUrl ? (
                  <img src={person.avatarUrl} alt={person.fullName} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-8 w-8" />
                )}
              </div>
              {canEdit && (
                <label className="absolute -right-1.5 -bottom-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-emerald-600 text-white shadow-md hover:bg-emerald-700">
                  <Camera className="h-3 w-3" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAvatarUpload(f);
                    }}
                  />
                </label>
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{person.fullName}</h2>
              {person.alternateName && (
                <p className="text-xs italic text-amber-800 dark:text-amber-300">
                  {t('genealogy.personAlternateName')}: {person.alternateName}
                </p>
              )}
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span className="rounded-full bg-slate-900/5 px-2.5 py-0.5 text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  {person.gender === 'MALE'
                    ? t('genealogy.genderMale')
                    : person.gender === 'FEMALE'
                      ? t('genealogy.genderFemale')
                      : t('genealogy.genderUnknown')}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 ${
                    person.living
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-500/20 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {person.living ? t('genealogy.personLiving') : t('genealogy.personDeceased')}
                </span>
                {person.birthOrder && (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-800 dark:text-amber-200">
                    {person.birthOrder === 1
                      ? t('genealogy.birthOrderFirst')
                      : t('genealogy.birthOrderN', { n: person.birthOrder })}
                  </span>
                )}
                {parents.length > 0 && (
                  <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-sky-700 dark:text-sky-300">
                    {formatParentType(currentParentType)}
                  </span>
                )}
              </div>
              {canEdit && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarUrlInput(person.avatarUrl?.startsWith('http') ? person.avatarUrl : '');
                      setShowAvatarUrlBox((v) => !v);
                    }}
                    className="cursor-pointer text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    {t('genealogy.pasteAvatarUrl')}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300/80 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-900/5 dark:border-white/15 dark:text-slate-200"
              >
                <Pencil className="h-3.5 w-3.5" />
                {editing ? t('common.cancel') : t('common.edit')}
              </button>
            )}
            {canDelete && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onRequestDeletePerson(person);
                    onClose();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-300"
                  title={t('common.delete')}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('common.delete')}</span>
                </button>
                {children.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onRequestDeleteBranch(person);
                      onClose();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-600/12 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-600/20 dark:text-rose-300"
                    title={t('genealogy.deleteBranchAction')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t('genealogy.deleteBranchAction')}</span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl p-1.5 text-slate-400 hover:bg-slate-900/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {canEdit && showAvatarUrlBox && (
          <form onSubmit={handleAvatarUrlSubmit} className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
            <input
              type="url"
              required
              value={avatarUrlInput}
              onChange={(e) => setAvatarUrlInput(e.target.value)}
              placeholder={t('genealogy.pasteImageUrlPlaceholder')}
              className="app-glass-input min-w-[200px] flex-1 rounded-xl px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setShowAvatarUrlBox(false)}
              className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs text-slate-500"
            >
              {t('common.cancel')}
            </button>
          </form>
        )}

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personFullNameHuy')}
                </label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personAlternateName')}
                </label>
                <input value={alternateName} onChange={(e) => setAlternateName(e.target.value)} placeholder={t('genealogy.personAlternatePlaceholder')} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.portalGenderCol')}
                </label>
                <GlassSelect
                  size="sm"
                  value={gender}
                  onChange={setGender}
                  options={[
                    { value: 'MALE', label: t('genealogy.genderMale') },
                    { value: 'FEMALE', label: t('genealogy.genderFemale') },
                    { value: 'UNKNOWN', label: t('genealogy.genderUnknown') },
                  ]}
                />
              </div>
              {parents.length > 0 || person.birthOrder != null ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {t('genealogy.personBirthOrder')}
                      </label>
                      <input type="number" min={1} max={30} value={birthOrder} onChange={(e) => setBirthOrder(e.target.value)} placeholder="1, 2..." className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <input type="checkbox" checked={living} onChange={(e) => setLiving(e.target.checked)} className="h-4 w-4 rounded accent-emerald-600" />
                        {t('genealogy.personLiving')}
                      </label>
                    </div>
                  </div>
                  {parents.length > 0 && (
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {t('genealogy.childParentRelationLabel')}
                      </label>
                      <GlassSelect
                        size="sm"
                        value={parentType}
                        onChange={(v) => setParentType(v as 'BIOLOGICAL' | 'ADOPTED' | 'OUT_OF_WEDLOCK')}
                        options={[
                          { value: 'BIOLOGICAL', label: t('genealogy.childTypeBiological') },
                          { value: 'ADOPTED', label: t('genealogy.childTypeAdopted') },
                          { value: 'OUT_OF_WEDLOCK', label: t('genealogy.childTypeOutOfWedlock') },
                        ]}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-end pb-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <input type="checkbox" checked={living} onChange={(e) => setLiving(e.target.checked)} className="h-4 w-4 rounded accent-emerald-600" />
                    {t('genealogy.personLiving')}
                  </label>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personBirthDateSolar')}
                </label>
                <GlassDatePicker
                  value={birthDate}
                  onChange={(val) => {
                    setBirthDate(val);
                    const lunar = solarIsoToLunarString(val);
                    if (lunar) setLunarBirthDate(lunar);
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personBirthDateLunar')}
                </label>
                <input
                  value={lunarBirthDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLunarBirthDate(val);
                    const solar = lunarStringToSolarIso(val);
                    if (solar) setBirthDate(solar);
                  }}
                  placeholder="DD/MM/YYYY"
                  className="app-glass-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.birthPlace')}
                </label>
                <input value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>

              {!living && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {t('genealogy.personDeathDateSolar')}
                    </label>
                    <GlassDatePicker
                      value={deathDate}
                      onChange={(val) => {
                        setDeathDate(val);
                        const lunar = solarIsoToLunarString(val);
                        if (lunar) setLunarDeathDate(lunar);
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {t('genealogy.personDeathDateLunar')}
                    </label>
                    <input
                      value={lunarDeathDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setLunarDeathDate(val);
                        const solar = lunarStringToSolarIso(val);
                        if (solar) setDeathDate(solar);
                      }}
                      placeholder="DD/MM/YYYY"
                      className="app-glass-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {t('genealogy.personDeathPlace')}
                    </label>
                    <input value={deathPlace} onChange={(e) => setDeathPlace(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {t('genealogy.personBurialPlace')}
                    </label>
                    <input value={burialPlace} onChange={(e) => setBurialPlace(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personOccupation')}
                </label>
                <input value={occupation} onChange={(e) => setOccupation(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personPhone')}
                </label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personAddress')}
                </label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('genealogy.personBiography')}
                </label>
                <textarea rows={3} value={biography} onChange={(e) => setBiography(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(false)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('common.cancel')}
              </button>
              <button type="submit" disabled={saving} className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                {t('common.save')}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Birth / Death / Traditional Info Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/70 bg-white/60 p-3.5 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                <p className="mb-2 flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                  <Calendar className="h-3.5 w-3.5" />
                  {t('genealogy.personBirthDeathSection')}
                </p>
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">{t('genealogy.personBirthDateSolar')}:</dt>
                    <dd className="font-medium tabular-nums text-slate-900 dark:text-white">{person.birthDate || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">{t('genealogy.personBirthDateLunar')}:</dt>
                    <dd className="font-medium text-slate-900 dark:text-white">{person.lunarBirthDate || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">{t('genealogy.birthPlace')}:</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-white">{person.birthPlace || '—'}</dd>
                  </div>
                  {!person.living && (
                    <>
                      <div className="flex justify-between gap-2 border-t border-slate-200/60 pt-1.5 dark:border-white/10">
                        <dt className="text-slate-500">{t('genealogy.personDeathDateSolar')}:</dt>
                        <dd className="font-medium tabular-nums text-slate-900 dark:text-white">{person.deathDate || '—'}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">{t('genealogy.personDeathDateLunar')}:</dt>
                        <dd className="font-semibold text-amber-800 dark:text-amber-300">{person.lunarDeathDate || '—'}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">{t('genealogy.personBurialPlace')}:</dt>
                        <dd className="text-right font-medium text-slate-900 dark:text-white">{person.burialPlace || person.deathPlace || '—'}</dd>
                      </div>
                    </>
                  )}
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-200/70 bg-white/60 p-3.5 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                <p className="mb-2 flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                  <Briefcase className="h-3.5 w-3.5" />
                  {t('genealogy.personLifeSection')}
                </p>
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">{t('genealogy.personOccupation')}:</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-white">{person.occupation || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="inline-flex items-center gap-1 text-slate-500">
                      <MapPin className="h-3 w-3" />
                      {t('genealogy.personAddress')}:
                    </dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-white">{person.address || '—'}</dd>
                  </div>
                  {person.living && (
                    <div className="flex justify-between gap-2">
                      <dt className="inline-flex items-center gap-1 text-slate-500">
                        <Phone className="h-3 w-3" />
                        {t('genealogy.personPhone')}:
                      </dt>
                      <dd className="font-medium tabular-nums text-slate-900 dark:text-white">{person.phone || '—'}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {person.biography && (
              <div className="rounded-2xl border border-slate-200/70 bg-white/60 p-3.5 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                <p className="mb-1.5 font-bold text-slate-800 dark:text-slate-100">{t('genealogy.personBiography')}</p>
                <p className="whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">{person.biography}</p>
              </div>
            )}

            {/* Relatives Quick Jump */}
            <div className="rounded-2xl border border-slate-200/70 bg-white/60 p-3.5 text-xs dark:border-white/10 dark:bg-white/[0.04]">
              <p className="mb-2 flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                <Users className="h-3.5 w-3.5 text-emerald-600" />
                {t('genealogy.personRelativesSection')}
              </p>
              <div className="space-y-2">
                {parents.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-500">{t('genealogy.parents')}:</span>
                    {parents.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectOtherPerson(p)}
                        className="cursor-pointer rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        {p.fullName}
                      </button>
                    ))}
                  </div>
                )}
                {spouses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Heart className="h-3 w-3 text-rose-500" />
                      {t('genealogy.spouses')}:
                    </span>
                    {spouses.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectOtherPerson(p)}
                        className="cursor-pointer rounded-full bg-rose-500/12 px-2.5 py-0.5 font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                      >
                        {p.fullName}
                      </button>
                    ))}
                  </div>
                )}
                {children.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-500">{t('genealogy.childrenLabel')}:</span>
                    {children.map((c) => (
                      <button
                        key={c.person.id}
                        type="button"
                        onClick={() => onSelectOtherPerson(c.person)}
                        className="cursor-pointer rounded-full bg-sky-500/12 px-2.5 py-0.5 font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
                      >
                        {c.person.fullName}
                        <span className="ml-1 text-[10px] font-normal opacity-80">({formatParentType(c.parentType)})</span>
                      </button>
                    ))}
                  </div>
                )}
                {parents.length === 0 && spouses.length === 0 && children.length === 0 && (
                  <p className="text-slate-400">{t('genealogy.noRelativesYet')}</p>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <FileText className="h-3.5 w-3.5 text-emerald-600" />
                {t('genealogy.notesTitle')} ({notes.length})
              </p>
              {notes.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/70 bg-white/50 p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    <p className="mt-0.5 whitespace-pre-line text-slate-600 dark:text-slate-300">{n.content}</p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onRequestDeleteNote(n.id)}
                      className="cursor-pointer rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {canEdit && (
                <form onSubmit={handleAddNote} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder={t('genealogy.noteTitlePlaceholder')}
                    className="app-glass-input rounded-xl px-3 py-1.5 text-xs sm:w-44"
                  />
                  <input
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder={t('genealogy.noteContentPlaceholder')}
                    className="app-glass-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t('genealogy.addNote')}
                  </button>
                </form>
              )}
            </div>

            {/* Merge duplicate removed by product policy */}
          </div>
        )}
      </div>
    </div>
  );
};
