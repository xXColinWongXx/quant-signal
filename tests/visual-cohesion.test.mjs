import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const { SecurityIdentity } = await import('../src/components/market/security-identity.tsx');
const { ActivityBadges } = await import('../src/components/market/presentation.tsx');
const render = (component, props) => renderToStaticMarkup(createElement(component, props));

test('shared security identity preserves the symbol route and complete company name', () => {
  const html = render(SecurityIdentity, {symbol:'BRK.B',name:'Berkshire Hathaway Inc.',compact:true});
  assert.match(html,/href="\/stocks\/BRK.B"/);
  assert.match(html,/title="Berkshire Hathaway Inc\."/);
  assert.match(html,/>BRK.B<\/a>/);
  assert.match(html,/security-identity-compact/);
  assert.doesNotMatch(render(SecurityIdentity,{symbol:'KO'}), /undefined|security-company|Unusual activity flagged/);
  assert.match(render(SecurityIdentity,{symbol:'KO',flagged:true}),/aria-label="Unusual activity flagged"/);
});
test('quiet activity labels retain all engine reasons and explicit incomplete states', () => {
  const html=render(ActivityBadges,{snapshot:{status:'flagged',reasons:[{id:'returnZScore',label:'Large Price Move'},{id:'relativeVolume',label:'High Relative Volume'}]}});
  assert.match(html,/Large Price Move/);
  assert.match(html,/High Relative Volume/);
  assert.match(render(ActivityBadges,{snapshot:{status:'incomplete'}}),/Partial activity assessment/);
  assert.match(render(ActivityBadges,{}),/Activity unavailable/);
});

const { MarketDataNotice } = await import('../src/components/market-data-notice.tsx');
test('compact freshness copy keeps warnings visible and calendar diagnostics secondary', () => {
  const html=render(MarketDataNotice,{freshness:{status:'stale',latestSession:'2026-10-23',lastSuccess:'2026-10-24T01:00:00Z',refreshFailed:false}});
  const [details, visible]=html.split('</details>');
  assert.match(details,/weekends and exchange holidays/);
  assert.match(html.split('<details>')[0],/Latest stored session ·/);
  assert.match(details,/dateTime="2026-10-23"/);
  assert.match(visible,/Stored data needs a freshness check/);
  assert.doesNotMatch(visible,/calendar date|exchange holidays/);
  assert.match(render(MarketDataNotice,{freshness:{status:'stale',refreshFailed:true}}).split('</details>')[1],/latest update failed/);
  assert.match(render(MarketDataNotice,{freshness:{status:'unavailable'}}).split('</details>')[1],/Price history is not available yet/);
});
