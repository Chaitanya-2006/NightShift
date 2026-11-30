export const modelId = 'WW70FG4S02AXTL';
export const model = {
  id: modelId,
  brand: 'Samsung',
  type: 'washer',
  title: 'Samsung 7.0 kg Front Load Washing Machine',
  url: 'https://www.samsung.com/in/support/model/WW70FG4S02AXTL/',
  manual: 'User Manual (DC68-04378C-01.pdf)',
  manualUrl: 'https://downloadcenter.samsung.com/content/UM/202603/20260327123047294/DC68-04378C-01.pdf#page=2'
};

export const wisprUrl = 'https://docs.wisprflow.ai/articles/2772472373-what-is-flow';
export const codes = {
  title: 'Samsung India · How to resolve 4C or 5C error codes on your Samsung Washing Machine',
  url: 'https://www.samsung.com/in/support/home-appliances/how-to-resolve-4e-or-5e-codes-on-your-samsung-washing-machine/'
};

export const manual = {
  title: 'Samsung · ' + model.manual,
  url: model.manualUrl,
  section: 'Troubleshooting · printed pp. 51, 54–55 (PDF sheet 2)'
};

const manualSection = section => ({ ...manual, section });
const informationCodes = manualSection('Information codes · printed p. 54');
const continuedCodes = manualSection('Information codes · printed p. 55');
const spinSection = manualSection('Does not drain and/or spin · printed p. 51');

export const codeMeanings = {
  '4C': { label: 'supplyCode', source: informationCodes },
  '4C2': { label: 'coldSupplyCode', source: informationCodes },
  '5C': { label: 'drainCode', source: informationCodes },
  '4E': { label: 'supplyCode', source: codes },
  '5E': { label: 'drainCode', source: codes },
  DC: { label: 'doorCode', source: informationCodes },
  OC: { label: 'overflowCode', source: informationCodes },
  LC: { label: 'drainOutletCode', source: continuedCodes },
  LC1: { label: 'drainOutletCode', source: continuedCodes },
  UB: { label: 'balanceCode', source: spinSection }
};

export const checks = {
  drainHose: {
    title: 'drainHose', text: 'drainCheck', possible: 'drainCause',
    source: spinSection,
    matches: s => s.codes.some(code => ['5C', '5E'].includes(code)) || s.observations.standingWater === 'present'
  },
  supplyHose: {
    title: 'supplyHose', text: 'supplyCheck', possible: 'supplyCause',
    source: { ...codes, section: '4E or 4C Error · Step 2' },
    extraSource: informationCodes,
    matches: s => s.codes.some(code => ['4C', '4E'].includes(code)) || s.observations.noFill === 'present'
  },
  door: {
    title: 'doorLook', text: 'doorCheck', possible: 'doorCode',
    source: informationCodes,
    matches: s => s.codes.includes('DC')
  },
  drainOutlet: {
    title: 'drainOutlet', text: 'drainOutletCheck', possible: 'drainOutletCode',
    source: continuedCodes,
    matches: s => s.codes.some(code => ['LC', 'LC1'].includes(code))
  },
  washerSurface: {
    title: 'washerSurface', text: 'washerSurfaceCheck', possible: 'balanceCode',
    source: spinSection,
    matches: s => s.codes.includes('UB') || (s.observations.noSpin === 'present' && s.observations.standingWater === 'absent')
  }
};

export const appliances = ['washer', 'fridge', 'fan', 'purifier'];
export const example = 'My washing machine stopped spinning, and there is still water inside.';
