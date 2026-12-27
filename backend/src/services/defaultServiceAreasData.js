const { CONTENT_STATUS } = require('../constants');

const area = (name, slug, mandal, opts = {}) => ({
  name,
  slug,
  mandal,
  district: opts.district ?? 'Palnadu',
  state: opts.state ?? 'Andhra Pradesh',
  aliases: opts.aliases ?? [],
  geoNote: opts.geoNote ?? '',
  status: opts.status ?? CONTENT_STATUS.DRAFT,
  isPrimary: Boolean(opts.isPrimary),
});

const DEFAULT_SERVICE_AREAS = [
  area('Macherla', 'macherla', 'Macherla', {
    aliases: ['Macharla'],
    geoNote: 'Primary ServiceDunia physical repair centre serving Macherla and surrounding Palnadu mandals.',
    status: CONTENT_STATUS.PUBLISHED,
    slugLocked: true,
    isPrimary: true,
  }),
  area('Gurazala', 'gurazala', 'Gurazala', { aliases: ['Gurzala'] }),
  area('Rentachintala', 'rentachintala', 'Rentachintala', { aliases: ['Rentachinthala'] }),
  area('Piduguralla', 'piduguralla', 'Piduguralla', { aliases: ['Pidugurala'] }),
  area('Veldurthi', 'veldurthi', 'Veldurthi', { aliases: ['Veldurthy', 'Veldurti'] }),
  area('Sirigiripadu', 'sirigiripadu', 'Veldurthi', { aliases: ['Sirigiri Padu'] }),
  area('Vijayapuri South', 'vijayapuri-south', 'Macherla', {
    aliases: ['Vijayapuri South Dam', 'Nagarjuna Sagar AP'],
    geoNote: 'Andhra Pradesh bank of Nagarjuna Sagar Dam under Macherla mandal, Palnadu district (distinct from Vijayapuri North in Nalgonda, Telangana).',
  }),
  area('Nagarjuna Sagar', 'nagarjuna-sagar', 'Macherla / Peddavoora', {
    district: 'Palnadu (AP) / Nalgonda (TS)',
    state: 'Andhra Pradesh / Telangana',
    aliases: ['Nagarjunasagar', 'Sagar'],
    geoNote: 'Dam and twin township spanning Vijayapuri South (Palnadu, Andhra Pradesh) and Vijayapuri North (Nalgonda, Telangana); devices are serviced at the Macherla centre.',
  }),
  area('Karempudi', 'karempudi', 'Karempudi', { aliases: ['Karampudi'] }),
  area('Durgi', 'durgi', 'Durgi'),
  area('Kambhampadu', 'kambhampadu', 'Macherla', { aliases: ['Kambampadu'] }),
  area('Koppunuru', 'koppunuru', 'Macherla', { aliases: ['Koppunur'] }),
  area('Jammalamadaka', 'jammalamadaka', 'Rentachintala'),
  area('Pasuvemula', 'pasuvemula', 'Rentachintala'),
  area('Rayavaram', 'rayavaram', 'Macherla'),
  area('Adigoppula', 'adigoppula', 'Durgi'),
  area('Kolagutla', 'kolagutla', 'Durgi'),
  area('Mutukuru', 'mutukuru', 'Durgi', { aliases: ['Muthukuru'] }),
  area('Goli', 'goli', 'Rentachintala'),
  area('Daida', 'daida', 'Gurazala'),
  area('Jettipalem', 'jettipalem', 'Rentachintala'),
  area('Paluvai', 'paluvai', 'Rentachintala', { aliases: ['Paluvoyi'] }),
  area('Dachepalli', 'dachepalli', 'Dachepalli', { aliases: ['Dachepalle'] }),
  area('Mandadi', 'mandadi', 'Veldurthi'),
  area('Tummarakota', 'tummarakota', 'Macherla', { aliases: ['Thummarakota'] }),
  area('Gangavaram', 'gangavaram', 'Gurazala'),
  area('Uppalapadu', 'uppalapadu', 'Veldurthi'),
  area('Machavaram', 'machavaram', 'Machavaram'),
  area('Bollapalle', 'bollapalle', 'Bollapalle', { aliases: ['Bollapalli'] }),
  area('Narasaraopet', 'narasaraopet', 'Narasaraopet', { aliases: ['Narasaraopeta'] }),
  area('Sattenapalle', 'sattenapalle', 'Sattenapalle', { aliases: ['Sattenapalli'] }),
  area('Vinukonda', 'vinukonda', 'Vinukonda'),
];

module.exports = { DEFAULT_SERVICE_AREAS };
