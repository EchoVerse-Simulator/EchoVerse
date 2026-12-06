import { useI18n } from '../i18n';
import { ASSET_CREDITS, THIRD_PARTY } from '../credits/registry';

/** Credits and licences. Text only: the app has no network, so there are no links. Everything shown here is generated from checked data. */
export function CreditsScreen({ onBack }: { onBack: () => void }) {
  const { t, lang, ltr } = useI18n();
  return (
    <main className="card">
      <button className="link" onClick={onBack}>{t('nav.back')}</button>
      <h1>{t('credits.title')}</h1>
      <p>{t('credits.intro')}</p>
      <h2>{t('credits.project.label')}</h2>
      <p>{t('credits.project.text')}</p>
      <h2>{t('credits.content.label')}</h2>
      <p>{t('credits.content.text')}</p>
      <h2>{t('credits.assets.label')}</h2>
      {ASSET_CREDITS.length === 0
        ? <p>{t('credits.assets.none')}</p>
        : <ul>{ASSET_CREDITS.map(a => (
            <li key={a.id}><strong>{a.title[lang]}</strong>
              <br />{t('credits.assets.creator', { value: a.creator })}
              <br />{t('credits.assets.source', { value: a.source })}
              <br />{t('credits.assets.licence', { value: a.licence })}
              <br />{t('credits.assets.usedIn', { value: a.usedIn[lang] })}
              <br />{t('credits.assets.changes', { value: a.changes[lang] })}</li>))}</ul>}
      <h2>{t('credits.software.label')}</h2>
      <p>{t('credits.software.text')}</p>
      <ul>{THIRD_PARTY.map(p => (
        <li key={p.name}><strong>{ltr(`${p.name} ${p.version}`)}</strong> · {ltr(p.license)}{p.copyright ? <> · <span dir="ltr">{p.copyright}</span></> : null}
          <details><summary>{t('credits.software.showLicence')}</summary><pre dir="ltr" style={{ whiteSpace: 'pre-wrap' }}>{p.text}</pre></details></li>))}</ul>
    </main>
  );
}
