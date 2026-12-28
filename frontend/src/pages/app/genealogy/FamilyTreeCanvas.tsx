import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp, GitBranch, Heart, Maximize2, Plus, Search, Trash2, User, ZoomIn, ZoomOut } from 'lucide-react';
import type { PersonItem, RelationshipItem } from '../../../services/heritageApi';

interface FamilyTreeCanvasProps {
  persons: PersonItem[];
  relationships: RelationshipItem[];
  canEdit: boolean;
  canDelete?: boolean;
  onSelectPerson: (person: PersonItem) => void;
  onQuickAddParent: (child: PersonItem) => void;
  onQuickAddChild: (parent: PersonItem) => void;
  onQuickAddSpouse: (person: PersonItem) => void;
  onQuickDeletePerson?: (person: PersonItem) => void;
  onQuickDeleteBranch?: (person: PersonItem) => void;
}

const CARD_W = 246;
const CARD_H = 148;
const SPOUSE_GAP = 42;
const SUBTREE_GAP_X = 48;
const ROW_GAP_Y = 92;
const PAD_LEFT = 128;
const PAD_TOP = 44;

interface PositionedNode {
  person: PersonItem;
  x: number;
  y: number;
  gen: number;
}

interface TreeUnit {
  id: number;
  members: PersonItem[];
  gen: number;
  childUnits: TreeUnit[];
  width: number;
  subtreeWidth: number;
}

export const FamilyTreeCanvas: React.FC<FamilyTreeCanvasProps> = ({
  persons,
  relationships,
  canEdit,
  canDelete = false,
  onSelectPerson,
  onQuickAddParent,
  onQuickAddChild,
  onQuickAddSpouse,
  onQuickDeletePerson,
  onQuickDeleteBranch,
}) => {
  const { t } = useTranslation();
  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 640;
  const [zoom, setZoom] = useState(isSmallScreen ? 0.72 : 1);
  const [search, setSearch] = useState('');
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  const layout = useMemo(() => {
    const parentsOf = new Map<number, number[]>();
    const childrenOf = new Map<number, number[]>();
    const spousesOf = new Map<number, number[]>();

    for (const r of relationships) {
      if (r.relationshipType === 'PARENT') {
        const ps = parentsOf.get(r.relatedPersonId) ?? [];
        if (!ps.includes(r.personId)) ps.push(r.personId);
        parentsOf.set(r.relatedPersonId, ps);

        const cs = childrenOf.get(r.personId) ?? [];
        if (!cs.includes(r.relatedPersonId)) cs.push(r.relatedPersonId);
        childrenOf.set(r.personId, cs);
      } else if (r.relationshipType === 'SPOUSE') {
        const s1 = spousesOf.get(r.personId) ?? [];
        if (!s1.includes(r.relatedPersonId)) s1.push(r.relatedPersonId);
        spousesOf.set(r.personId, s1);

        const s2 = spousesOf.get(r.relatedPersonId) ?? [];
        if (!s2.includes(r.personId)) s2.push(r.personId);
        spousesOf.set(r.relatedPersonId, s2);
      }
    }

    // 1. Compute generation for each person (ancestors first, then align spouses to same gen)
    const genMap = new Map<number, number>();
    const visiting = new Set<number>();
    const computeGen = (id: number): number => {
      if (genMap.has(id)) return genMap.get(id)!;
      if (visiting.has(id)) return 1;
      visiting.add(id);
      const ps = parentsOf.get(id) ?? [];
      const g = ps.length === 0 ? 1 : Math.max(...ps.map(computeGen)) + 1;
      visiting.delete(id);
      genMap.set(id, g);
      return g;
    };
    for (const p of persons) computeGen(p.id);

    // Align spouses without parents to their partner's generation
    for (let pass = 0; pass < 3; pass++) {
      for (const p of persons) {
        const myParents = parentsOf.get(p.id) ?? [];
        if (myParents.length === 0) {
          const sp = spousesOf.get(p.id) ?? [];
          for (const sid of sp) {
            const sg = genMap.get(sid);
            if (sg && sg > (genMap.get(p.id) ?? 1)) {
              genMap.set(p.id, sg);
            }
          }
        }
      }
    }

    // 2. Build recursive subtree-centered Family Units (cp.giaphadaiviet.vn style)
    const personById = new Map<number, PersonItem>(persons.map((p) => [p.id, p]));
    const sortPersons = (arr: PersonItem[]) =>
      arr.slice().sort((a, b) => {
        const ga = genMap.get(a.id) ?? 1;
        const gb = genMap.get(b.id) ?? 1;
        if (ga !== gb) return ga - gb;
        const oa = a.birthOrder ?? 99;
        const ob = b.birthOrder ?? 99;
        if (oa !== ob) return oa - ob;
        return (a.birthDate ?? '9999').localeCompare(b.birthDate ?? '9999') || a.id - b.id;
      });

    const sortedAll = sortPersons(persons);
    const placedInUnit = new Set<number>();
    const unitOfPerson = new Map<number, TreeUnit>();
    const allUnits: TreeUnit[] = [];

    // Prefer starting units with bloodline persons (who have parents in tree) or earlier birthOrder
    const bloodlineFirst = sortedAll.slice().sort((a, b) => {
      const ga = genMap.get(a.id) ?? 1;
      const gb = genMap.get(b.id) ?? 1;
      if (ga !== gb) return ga - gb;
      const aHasP = (parentsOf.get(a.id)?.length ?? 0) > 0 ? 0 : 1;
      const bHasP = (parentsOf.get(b.id)?.length ?? 0) > 0 ? 0 : 1;
      if (aHasP !== bHasP) return aHasP - bHasP;
      const oa = a.birthOrder ?? 99;
      const ob = b.birthOrder ?? 99;
      if (oa !== ob) return oa - ob;
      return (a.birthDate ?? '9999').localeCompare(b.birthDate ?? '9999') || a.id - b.id;
    });

    for (const p of bloodlineFirst) {
      if (placedInUnit.has(p.id)) continue;
      placedInUnit.add(p.id);
      const pGen = genMap.get(p.id) ?? 1;
      const members: PersonItem[] = [p];
      for (const sid of spousesOf.get(p.id) ?? []) {
        const sp = personById.get(sid);
        if (sp && !placedInUnit.has(sp.id) && (genMap.get(sp.id) ?? 1) === pGen) {
          placedInUnit.add(sp.id);
          members.push(sp);
        }
      }
      const unitWidth = members.length * CARD_W + Math.max(0, members.length - 1) * SPOUSE_GAP;
      const unit: TreeUnit = {
        id: p.id,
        members,
        gen: pGen,
        childUnits: [],
        width: unitWidth,
        subtreeWidth: unitWidth,
      };
      allUnits.push(unit);
      for (const m of members) unitOfPerson.set(m.id, unit);
    }

    // Link each unit to its parent unit (forming a clean forest with zero cycles)
    const attachedAsChild = new Set<number>();
    for (const unit of allUnits) {
      let parentUnit: TreeUnit | null = null;
      for (const m of unit.members) {
        const pids = parentsOf.get(m.id) ?? [];
        for (const pid of pids) {
          const pu = unitOfPerson.get(pid);
          if (pu && pu.id !== unit.id && pu.gen < unit.gen) {
            parentUnit = pu;
            break;
          }
        }
        if (parentUnit) break;
      }
      if (parentUnit) {
        parentUnit.childUnits.push(unit);
        attachedAsChild.add(unit.id);
      }
    }

    // Sort children within each parent unit by birthOrder / birthDate
    for (const u of allUnits) {
      u.childUnits.sort((a, b) => {
        const pa = a.members[0];
        const pb = b.members[0];
        const oa = pa.birthOrder ?? 99;
        const ob = pb.birthOrder ?? 99;
        if (oa !== ob) return oa - ob;
        return (pa.birthDate ?? '9999').localeCompare(pb.birthDate ?? '9999') || pa.id - pb.id;
      });
    }

    const roots = allUnits.filter((u) => !attachedAsChild.has(u.id));

    // Bottom-up subtree width calculation
    const visitedWidth = new Set<number>();
    const computeSubtreeWidth = (u: TreeUnit): number => {
      if (visitedWidth.has(u.id)) return u.width;
      visitedWidth.add(u.id);
      if (u.childUnits.length === 0) {
        u.subtreeWidth = u.width;
        return u.subtreeWidth;
      }
      const childrenTotal =
        u.childUnits.reduce((sum, c) => sum + computeSubtreeWidth(c), 0) +
        (u.childUnits.length - 1) * SUBTREE_GAP_X;
      u.subtreeWidth = Math.max(u.width, childrenTotal);
      return u.subtreeWidth;
    };
    for (const r of roots) computeSubtreeWidth(r);

    // Top-down centered placement
    const positioned = new Map<number, PositionedNode>();
    const marriageLinks: Array<{ a: PositionedNode; b: PositionedNode }> = [];
    const sortedGens = Array.from(new Set(persons.map((p) => genMap.get(p.id) ?? 1))).sort((a, b) => a - b);
    const genIndexMap = new Map<number, number>(sortedGens.map((g, idx) => [g, idx]));
    const genRows = sortedGens.map((gen, idx) => ({
      gen,
      y: PAD_TOP + idx * (CARD_H + ROW_GAP_Y),
    }));

    const visitedPlace = new Set<number>();
    const placeUnit = (u: TreeUnit, leftX: number) => {
      if (visitedPlace.has(u.id)) return;
      visitedPlace.add(u.id);
      const rowIdx = genIndexMap.get(u.gen) ?? 0;
      const y = PAD_TOP + rowIdx * (CARD_H + ROW_GAP_Y);
      const unitStartX = leftX + (u.subtreeWidth - u.width) / 2;

      u.members.forEach((person, idx) => {
        const node: PositionedNode = {
          person,
          x: unitStartX + idx * (CARD_W + SPOUSE_GAP),
          y,
          gen: u.gen,
        };
        positioned.set(person.id, node);
        if (idx > 0) {
          const prev = positioned.get(u.members[idx - 1].id);
          if (prev) marriageLinks.push({ a: prev, b: node });
        }
      });

      if (u.childUnits.length > 0) {
        const childrenTotal =
          u.childUnits.reduce((sum, c) => sum + c.subtreeWidth, 0) +
          (u.childUnits.length - 1) * SUBTREE_GAP_X;
        let childX = leftX + (u.subtreeWidth - childrenTotal) / 2;
        for (const c of u.childUnits) {
          placeUnit(c, childX);
          childX += c.subtreeWidth + SUBTREE_GAP_X;
        }
      }
    };

    let rootCursorX = PAD_LEFT;
    for (const r of roots) {
      placeUnit(r, rootCursorX);
      rootCursorX += r.subtreeWidth + SUBTREE_GAP_X * 1.3;
    }

    const maxWidth = Math.max(820, Math.ceil(rootCursorX + 64));

    // 3. Build clean rounded-elbow orthogonal parent-to-child connector paths
    const parentPaths: string[] = [];
    const anchorDots: Array<{ x: number; y: number }> = [];
    const siblingGroups = new Map<string, { anchorX: number; anchorY: number; children: PositionedNode[] }>();

    for (const p of persons) {
      const childNode = positioned.get(p.id);
      if (!childNode) continue;
      const pids = (parentsOf.get(p.id) ?? []).filter((id) => positioned.has(id)).sort((a, b) => a - b);
      if (pids.length === 0) continue;
      const key = pids.join('-');
      let group = siblingGroups.get(key);
      if (!group) {
        const pNodes = pids.map((id) => positioned.get(id)!);
        // If 2 parents are adjacent spouses on the same row, drop stem cleanly from marriage midpoint!
        let anchorX: number;
        let anchorY: number;
        if (
          pNodes.length === 2 &&
          pNodes[0].y === pNodes[1].y &&
          Math.abs(Math.abs(pNodes[0].x - pNodes[1].x) - (CARD_W + SPOUSE_GAP)) < 4
        ) {
          const leftParent = pNodes[0].x < pNodes[1].x ? pNodes[0] : pNodes[1];
          anchorX = leftParent.x + CARD_W + SPOUSE_GAP / 2;
          anchorY = leftParent.y + CARD_H / 2 + 12;
        } else {
          const minX = Math.min(...pNodes.map((n) => n.x + CARD_W / 2));
          const maxX = Math.max(...pNodes.map((n) => n.x + CARD_W / 2));
          anchorX = (minX + maxX) / 2;
          anchorY = Math.max(...pNodes.map((n) => n.y)) + CARD_H;
        }
        group = { anchorX, anchorY, children: [] };
        siblingGroups.set(key, group);
      }
      group.children.push(childNode);
    }

    const R = 10; // smooth elbow radius
    for (const group of siblingGroups.values()) {
      const { anchorX, anchorY, children } = group;
      const minChildY = Math.min(...children.map((c) => c.y));
      const midY = minChildY - ROW_GAP_Y * 0.45;
      const childCenters = children
        .map((c) => ({ cx: c.x + CARD_W / 2, cy: c.y }))
        .sort((a, b) => a.cx - b.cx);

      // Vertical stem from parent/couple down to horizontal sibling bar
      parentPaths.push(`M ${anchorX.toFixed(1)} ${anchorY.toFixed(1)} V ${midY.toFixed(1)}`);

      if (childCenters.length === 1 && Math.abs(childCenters[0].cx - anchorX) < 2) {
        // Straight direct drop when single child is directly centered under parent
        parentPaths.push(`M ${anchorX.toFixed(1)} ${midY.toFixed(1)} V ${childCenters[0].cy.toFixed(1)}`);
        anchorDots.push({ x: childCenters[0].cx, y: childCenters[0].cy });
      } else {
        const leftX = Math.min(anchorX, childCenters[0].cx);
        const rightX = Math.max(anchorX, childCenters[childCenters.length - 1].cx);
        if (rightX > leftX) {
          parentPaths.push(`M ${leftX.toFixed(1)} ${midY.toFixed(1)} H ${rightX.toFixed(1)}`);
        }
        for (const c of childCenters) {
          const dx = c.cx - anchorX;
          if (Math.abs(dx) < R || childCenters.length > 2) {
            parentPaths.push(`M ${c.cx.toFixed(1)} ${midY.toFixed(1)} V ${c.cy.toFixed(1)}`);
          } else {
            const dir = dx > 0 ? 1 : -1;
            const elbowStart = c.cx - dir * R;
            parentPaths.push(
              `M ${elbowStart.toFixed(1)} ${midY.toFixed(1)} Q ${c.cx.toFixed(1)} ${midY.toFixed(1)} ${c.cx.toFixed(1)} ${(midY + R).toFixed(1)} V ${c.cy.toFixed(1)}`
            );
          }
          anchorDots.push({ x: c.cx, y: c.cy });
        }
      }
    }

    const totalHeight = Math.max(400, PAD_TOP + sortedGens.length * (CARD_H + ROW_GAP_Y) + 48);
    return {
      nodes: Array.from(positioned.values()),
      marriageLinks,
      parentPaths,
      anchorDots,
      genRows,
      width: maxWidth,
      height: totalHeight,
    };
  }, [persons, relationships]);

  const yearSpan = (p: PersonItem) => {
    const b = p.birthDate ? p.birthDate.slice(0, 4) : '?';
    if (p.living) return `${b} – ${t('genealogy.personLivingShort')}`;
    const d = p.deathDate ? p.deathDate.slice(0, 4) : '?';
    return `${b} – ${d}`;
  };

  const matchQuery = search.trim().toLowerCase();

  return (
    <div className="space-y-3">
      {/* cp.giaphadaiviet.vn-inspired Tree Toolbar (Mobile-first) */}
      <div className="app-glass-card flex flex-col gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('genealogy.portalSearchPerson')}
              className="app-glass-input w-full rounded-xl py-2 pr-3 pl-8 text-xs sm:py-1.5"
            />
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
              {t('genealogy.genderMale')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              {t('genealogy.genderFemale')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
              {t('genealogy.personDeceased')}
            </span>
          </div>
        </div>
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.1).toFixed(2)))}
            className="cursor-pointer rounded-xl border border-slate-200/80 bg-white/70 p-2 text-slate-700 hover:bg-white sm:p-1.5 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
          <span className="min-w-[44px] text-center text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
            className="cursor-pointer rounded-xl border border-slate-200/80 bg-white/70 p-2 text-slate-700 hover:bg-white sm:p-1.5 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(typeof window !== 'undefined' && window.innerWidth < 640 ? 0.72 : 1);
              setPan({ x: 0, y: 0 });
            }}
            className="cursor-pointer rounded-xl border border-slate-200/80 bg-white/70 p-2 text-slate-700 hover:bg-white sm:p-1.5 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            title="Reset view"
          >
            <Maximize2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Pan/Zoom Heritage Canvas (Mouse + Touch support) */}
      <div
        className="glass-scrollbar relative h-[64vh] min-h-[460px] w-full cursor-grab overflow-auto rounded-3xl border border-amber-900/10 bg-gradient-to-b from-amber-50/55 via-white/70 to-emerald-50/45 shadow-inner active:cursor-grabbing sm:h-[600px] dark:border-white/10 dark:from-slate-950/70 dark:via-slate-900/60 dark:to-emerald-950/35"
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
        }}
        onMouseMove={(e) => {
          if (!dragRef.current.active) return;
          setPan({
            x: dragRef.current.ox + (e.clientX - dragRef.current.sx),
            y: dragRef.current.oy + (e.clientY - dragRef.current.sy),
          });
        }}
        onMouseUp={() => {
          dragRef.current.active = false;
        }}
        onMouseLeave={() => {
          dragRef.current.active = false;
        }}
        onTouchStart={(e) => {
          if (e.touches.length !== 1 || (e.target as HTMLElement).closest('button')) return;
          const t0 = e.touches[0];
          dragRef.current = { active: true, sx: t0.clientX, sy: t0.clientY, ox: pan.x, oy: pan.y };
        }}
        onTouchMove={(e) => {
          if (!dragRef.current.active || e.touches.length !== 1) return;
          const t0 = e.touches[0];
          setPan({
            x: dragRef.current.ox + (t0.clientX - dragRef.current.sx),
            y: dragRef.current.oy + (t0.clientY - dragRef.current.sy),
          });
        }}
        onTouchEnd={() => {
          dragRef.current.active = false;
        }}
      >
        {/* Subtle heritage dot grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-35 dark:opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(16,185,129,0.28) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div
          className="relative origin-top-left transition-transform duration-75"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* Full-Width Subtle Generation Ruler Bands */}
          {layout.genRows.map((row, idx) => (
            <div
              key={row.gen}
              className={`pointer-events-none absolute inset-x-0 flex items-center border-y ${
                idx % 2 === 0
                  ? 'border-amber-900/[0.05] bg-amber-500/[0.025] dark:border-white/[0.04] dark:bg-white/[0.015]'
                  : 'border-transparent bg-transparent'
              }`}
              style={{ top: row.y - 16, height: CARD_H + 32 }}
            >
              <span className="ml-3 rounded-xl border border-amber-700/25 bg-amber-100/90 px-3 py-1 text-[11px] font-bold tracking-wide text-amber-900 shadow-2xs dark:border-amber-400/25 dark:bg-amber-500/15 dark:text-amber-200">
                {t('genealogy.portalGenLabel', { gen: row.gen })}
              </span>
            </div>
          ))}

          {/* SVG Crisp Orthogonal Tree Connectors & Marriage Lines */}
          <svg
            width={layout.width}
            height={layout.height}
            className="pointer-events-none absolute inset-0"
          >
            {layout.parentPaths.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-emerald-700/60 dark:text-emerald-400/55"
              />
            ))}
            {layout.anchorDots.map((pt, i) => (
              <circle
                key={`dot-${i}`}
                cx={pt.x}
                cy={pt.y}
                r={3.5}
                className="fill-emerald-600 dark:fill-emerald-400"
              />
            ))}
            {layout.marriageLinks.map((m, i) => {
              const x1 = m.a.x + CARD_W;
              const y1 = m.a.y + CARD_H / 2;
              const x2 = m.b.x;
              const y2 = m.b.y + CARD_H / 2;
              return (
                <g key={i}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#e11d48"
                    strokeWidth={2.5}
                    strokeOpacity={0.75}
                  />
                </g>
              );
            })}
          </svg>

          {/* Marriage Heart Badges */}
          {layout.marriageLinks.map((m, i) => (
            <div
              key={i}
              className="pointer-events-none absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-rose-300 bg-white text-rose-500 shadow-xs dark:border-rose-500/40 dark:bg-slate-900"
              style={{ left: m.a.x + CARD_W + SPOUSE_GAP / 2, top: m.a.y + CARD_H / 2 }}
            >
              <Heart className="h-2.5 w-2.5 fill-current" />
            </div>
          ))}

          {/* Traditional Vietnamese Portrait Person Cards */}
          {layout.nodes.map(({ person, x, y }) => {
            const isMale = person.gender === 'MALE';
            const isFemale = person.gender === 'FEMALE';
            const isMatch = matchQuery.length > 0 && `${person.fullName} ${person.alternateName ?? ''}`.toLowerCase().includes(matchQuery);
            const borderCls = !person.living
              ? 'border-slate-400/60 dark:border-slate-500/50'
              : isMale
                ? 'border-teal-500/50 dark:border-teal-400/40'
                : isFemale
                  ? 'border-rose-400/55 dark:border-rose-400/40'
                  : 'border-amber-500/45 dark:border-amber-400/35';
            const topBarCls = !person.living
              ? 'bg-slate-500'
              : isMale
                ? 'bg-gradient-to-r from-teal-600 to-emerald-500'
                : isFemale
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                  : 'bg-gradient-to-r from-amber-500 to-orange-400';

            const hasChildren = relationships.some(
              (r) => r.relationshipType === 'PARENT' && r.personId === person.id
            );
            const bioParentCount = relationships.filter(
              (r) =>
                r.relationshipType === 'PARENT' &&
                r.relatedPersonId === person.id &&
                (!r.parentType || r.parentType === 'BIOLOGICAL')
            ).length;

            return (
              <div
                key={person.id}
                style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
                className={`group absolute flex flex-col justify-between overflow-hidden rounded-2xl border bg-white/95 shadow-md backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-xl dark:bg-slate-900/92 ${borderCls} ${
                  isMatch ? 'ring-2 ring-amber-500 ring-offset-2 dark:ring-offset-slate-950' : ''
                }`}
              >
                <div className={`h-1.5 w-full shrink-0 ${topBarCls}`} />

                {/* Dedicated Card Header Row (birth order / status + delete actions — never overlaps name) */}
                <div className="flex items-center justify-between gap-1 px-3 pt-1.5">
                  <div className="flex min-w-0 items-center gap-1">
                    {person.birthOrder ? (
                      <span className="truncate rounded-md bg-slate-900/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                        {person.birthOrder === 1
                          ? t('genealogy.birthOrderFirst')
                          : t('genealogy.birthOrderN', { n: person.birthOrder })}
                      </span>
                    ) : (
                      <span className="truncate rounded-md bg-slate-900/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-white/10 dark:text-slate-400">
                        {isMale
                          ? t('genealogy.genderMale')
                          : isFemale
                            ? t('genealogy.genderFemale')
                            : t('genealogy.genderOther')}
                      </span>
                    )}
                    {!person.living && person.lunarDeathDate && (
                      <span className="truncate rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-200">
                        {t('genealogy.lunarAnnivShort')}: {person.lunarDeathDate}
                      </span>
                    )}
                  </div>
                  {canDelete && (onQuickDeletePerson || onQuickDeleteBranch) && (
                    <div className="flex shrink-0 items-center gap-0.5">
                      {onQuickDeletePerson && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickDeletePerson(person);
                          }}
                          title={t('common.delete')}
                          className="cursor-pointer rounded-md p-1 text-rose-500/80 transition hover:bg-rose-500/15 hover:text-rose-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                      {hasChildren && onQuickDeleteBranch && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickDeleteBranch(person);
                          }}
                          title={t('genealogy.deleteBranchAction')}
                          className="cursor-pointer rounded-md p-1 text-amber-600/85 transition hover:bg-amber-500/15 hover:text-amber-700 dark:text-amber-400"
                        >
                          <GitBranch className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Main Person Body (unclipped full name + alternate name + life span) */}
                <button
                  type="button"
                  onClick={() => onSelectPerson(person)}
                  className="flex flex-1 cursor-pointer items-center gap-3 px-3 py-1.5 text-left"
                >
                  <div
                    className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 shadow-2xs ${
                      !person.living
                        ? 'border-slate-400 bg-slate-200 text-slate-600 grayscale dark:bg-slate-800 dark:text-slate-300'
                        : isMale
                          ? 'border-teal-500/60 bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                          : isFemale
                            ? 'border-rose-400/60 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'border-amber-400/60 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {person.avatarUrl ? (
                      <img src={person.avatarUrl} alt={person.fullName} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-6 w-6" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p
                      title={person.fullName}
                      className="line-clamp-2 text-[12.5px] leading-snug font-bold text-slate-900 dark:text-white"
                    >
                      {person.fullName}
                    </p>
                    {person.alternateName && (
                      <p className="truncate text-[10.5px] italic text-amber-800/85 dark:text-amber-300/85">
                        {person.alternateName}
                      </p>
                    )}
                    <p className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                      {yearSpan(person)}
                    </p>
                  </div>
                </button>

                {/* Quick Actions Footer (always neatly docked, never covers text) */}
                {canEdit && (
                  <div className="flex shrink-0 items-center justify-between gap-1 border-t border-slate-200/70 bg-slate-50/90 px-2 py-1.5 dark:border-white/10 dark:bg-white/[0.04]">
                    <button
                      type="button"
                      disabled={bioParentCount >= 2}
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAddParent(person);
                      }}
                      className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-700 transition hover:bg-amber-500/12 disabled:cursor-not-allowed disabled:opacity-35 dark:text-amber-300"
                      title={t('genealogy.quickAddParent')}
                    >
                      <ArrowUp className="h-3 w-3" />
                      {t('genealogy.quickAddParent')}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAddSpouse(person);
                      }}
                      className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-[10.5px] font-semibold text-rose-600 transition hover:bg-rose-500/12 dark:text-rose-300"
                    >
                      <Heart className="h-3 w-3" />
                      {t('genealogy.quickAddSpouse')}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAddChild(person);
                      }}
                      className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 transition hover:bg-emerald-500/12 dark:text-emerald-300"
                    >
                      <Plus className="h-3 w-3" />
                      {t('genealogy.quickAddChild')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
