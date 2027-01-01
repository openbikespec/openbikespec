export const STATUS_COLOR = { ok: '#14532d', warn: '#854d0e', err: '#b91c1c', none: '#7b8591' };
export const STATUS_TEXT = { ok: 'Fits', warn: 'Warn', err: 'Mismatch', none: 'Not checked' };

export const JOINT_META = {
  headtube: { name: 'Head tube / fork', clean: 'No conflicts.', empty: 'No fork, headset, or cockpit part selected.' },
  bb: { name: 'Bottom bracket / crank', clean: 'No conflicts.', empty: 'No crankset or bottom bracket selected.' },
  clearance: { name: 'Rear tire clearance', clean: 'No conflicts.', empty: 'No wheelset or tire selected.' },
  hub: { name: 'Rear hub / drivetrain', clean: 'No conflicts.', empty: 'No wheelset, cassette, or rear derailleur selected.' },
  brake: { name: 'Rear brake mount', clean: 'No conflicts.', empty: 'No brake caliper or rotor selected.' },
};

export const JOINT_PART_TYPES = {
  headtube: ['fork', 'headset', 'stem', 'handlebar'],
  bb: ['crankset', 'bottom_bracket', 'front_derailleur', 'chain'],
  clearance: ['wheelset', 'rim', 'tire'],
  hub: ['wheelset', 'hub', 'cassette', 'rear_derailleur'],
  brake: ['brake_caliper', 'brake', 'rotor'],
};

export const JOINT_ORDER = ['headtube', 'bb', 'clearance', 'hub', 'brake'];

export const SCENARIOS = {
  clean: {
    frame: 'openbikespec.org/frame/surly/karate-monkey/gen3/m',
    fork: '',
    bundle: 'openbikespec.org/bundle/shimano/deore-xt-m8100-1x12-10-51t',
    wheelset: 'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-micro-spline',
    tire: 'openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr',
    brake: '',
    focus: 'headtube',
    view: 'iso',
  },
  warning: {
    frame: 'openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m',
    fork: 'openbikespec.org/part/fox/32-tc-factory-700c-40mm-45mm',
    bundle: 'openbikespec.org/bundle/sram/gx-eagle-axs-1x12-10-52t',
    wheelset: 'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr',
    tire: 'openbikespec.org/part/continental/terra-speed-protection-700x40c',
    brake: '',
    focus: 'hub',
    fly: 'hub',
  },
  conflict: {
    frame: 'openbikespec.org/frame/ibis/ripley/v5/lg',
    fork: 'openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm',
    bundle: 'openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t',
    wheelset: 'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr',
    tire: 'openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr',
    brake: '',
    focus: 'clearance',
    fly: 'clearance',
  },
};

export function getFindingPosition(item) {
  const cmp = item.comparison ?? {};
  const pos = String(cmp.position ?? '').toLowerCase();
  if (pos === 'front' || pos === 'rear') return pos;
  const text = String(item.message ?? cmp.reason ?? '');
  const hasFront = /\bfront\b/i.test(text);
  const hasRear = /\brear\b/i.test(text);
  if (hasFront && !hasRear) return 'front';
  if (hasRear && !hasFront) return 'rear';
  return '';
}

export function classifyFinding(item) {
  const cmp = item.comparison ?? {};
  const role = cmp.role ?? '';
  const pos = getFindingPosition(item);
  const code = String(item.code ?? cmp.key ?? '').toUpperCase();
  const text = String(item.message ?? cmp.reason ?? item.partName ?? '').toUpperCase();

  if (
    role === 'tire_clearance' ||
    code.includes('CLEARANCE') ||
    code.includes('TIRE_') ||
    code.includes('HOOKLESS') ||
    code.includes('RIM_WIDTH') ||
    code.includes('WHEEL_SIZE') ||
    code.includes('TIRE_COVERAGE')
  ) {
    return pos === 'front' ? 'headtube' : 'clearance';
  }
  if (pos === 'front' && (role === 'axle' || role === 'wheel_bsd' || role === 'brake_mount')) {
    return 'headtube';
  }
  if (
    role === 'headset' ||
    role === 'steerer' ||
    role === 'crown_race' ||
    role === 'control_clamp' ||
    role === 'fork' ||
    role === 'handlebar_clamp' ||
    role === 'stem' ||
    code.startsWith('FORK_') ||
    code.startsWith('HEADSET_') ||
    code.startsWith('UNCHECKED_FRONT')
  ) {
    return 'headtube';
  }
  if (role === 'shift_actuation') {
    return pos === 'front' ? 'bb' : 'hub';
  }
  if (
    role === 'bottom_bracket' ||
    role === 'crank_spindle' ||
    role === 'drivetrain' ||
    role === 'front_derailleur' ||
    role === 'front_derailleur_mount' ||
    role === 'chain_profile' ||
    code.includes('BB_') ||
    code.includes('CRANK') ||
    code.includes('CHAINRING') ||
    code.includes('CHAINLINE')
  ) {
    return 'bb';
  }
  if ((role === 'axle' || role === 'wheel_bsd') && (pos === 'rear' || !pos)) {
    return 'hub';
  }
  if (
    role === 'freehub' ||
    role === 'cassette_indexing' ||
    role === 'derailleur_hanger' ||
    role === 'cassette' ||
    code.includes('FREEHUB') ||
    code.includes('HUB') ||
    code.includes('AXLE') ||
    code.includes('DRIVETRAIN')
  ) {
    return 'hub';
  }
  if (
    role === 'brake_mount' ||
    role === 'rotor_mount' ||
    role === 'brake_actuation' ||
    role === 'brake_rotor' ||
    role === 'rotor_diameter' ||
    code.includes('BRAKE') ||
    code.includes('ROTOR')
  ) {
    return 'brake';
  }
  if (text.includes('TIRE')) return pos === 'front' ? 'headtube' : 'clearance';
  return null;
}

export function isTireClearanceFinding(item) {
  const role = item.comparison?.role ?? '';
  const code = String(item.code ?? item.comparison?.key ?? '').toUpperCase();
  return role === 'tire_clearance' || code.includes('CLEARANCE') || code.includes('TIRE_POSITION_CLEARANCE');
}

export function mapCompatibilityToJoints(result, selectedParts) {
  const buckets = Object.fromEntries(
    JOINT_ORDER.map((id) => [id, { id, name: JOINT_META[id].name, mismatches: [], warnings: [] }]),
  );
  const other = [];
  let frontTireVisualErr = false;
  let rearTireVisualErr = false;
  let frontHubErr = false;

  for (const m of result.mismatches) {
    const cmp = m.comparison ?? {};
    const detail = cmp.reason ?? `${(cmp.specsA ?? []).join(', ')} vs ${(cmp.specsB ?? []).join(', ')}`;
    const entry = {
      severity: 'err',
      code: cmp.key ?? cmp.role ?? 'MISMATCH',
      partName: m.partName ?? 'Part',
      detail,
    };
    if (cmp.role === 'axle' && cmp.position === 'front') frontHubErr = true;
    if (isTireClearanceFinding(m)) {
      const pos = getFindingPosition(m);
      if (pos === 'front') frontTireVisualErr = true;
      else if (pos === 'rear') rearTireVisualErr = true;
      else {
        frontTireVisualErr = true;
        rearTireVisualErr = true;
      }
    }
    const target = classifyFinding(m);
    if (target) buckets[target].mismatches.push(entry);
    else other.push(entry);
  }

  for (const w of result.warnings) {
    const entry = {
      severity: 'warn',
      code: w.code ?? 'WARNING',
      partName: w.partName ?? 'Part',
      detail: w.message ?? 'Check compatibility note.',
    };
    if (isTireClearanceFinding(w)) {
      const pos = getFindingPosition(w);
      if (pos === 'front') frontTireVisualErr = true;
      else if (pos === 'rear') rearTireVisualErr = true;
      else {
        frontTireVisualErr = true;
        rearTireVisualErr = true;
      }
    }
    const target = classifyFinding(w);
    if (target) buckets[target].warnings.push(entry);
    else other.push(entry);
  }

  const rearHubErr = buckets.hub.mismatches.length > 0;

  const joints = JOINT_ORDER.map((id) => {
    const b = buckets[id];
    const relevant = selectedParts.some((p) => JOINT_PART_TYPES[id].includes(p.type));
    const status = b.mismatches.length > 0 ? 'err' : b.warnings.length > 0 ? 'warn' : relevant ? 'ok' : 'none';
    const items = [...b.mismatches, ...b.warnings];
    const primaryCode = items[0]?.code ?? '';
    const primaryText = items[0]
      ? `${items[0].partName}: ${items[0].detail}`
      : status === 'none'
        ? JOINT_META[id].empty
        : JOINT_META[id].clean;
    return { id, name: b.name, status, mismatches: b.mismatches, warnings: b.warnings, items, primaryCode, primaryText };
  });

  return { result, joints, other, frontTireVisualErr, rearTireVisualErr, frontHubErr, rearHubErr };
}
