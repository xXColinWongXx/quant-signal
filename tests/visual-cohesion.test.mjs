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
