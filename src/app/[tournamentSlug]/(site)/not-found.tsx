// An address of the tournament that names nothing: said in the frame, so the rail and the phone's
// bars still lead on. A tournament that does not exist is the root's not-found page.

import { getTranslations } from 'next-intl/server';

export default async function NothingHere() {
  const t = await getTranslations('site');
  return <div className="site-nothing"><h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold">{t('notFound')}</h1></div>;
}
