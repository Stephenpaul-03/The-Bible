const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');
const { translate } = loader()('src/i18n/messages.ts');
const flush = () => new Promise(resolve => setImmediate(resolve));
const source = { id:'note',kind:'note',reference:{translationId:'en',bookId:'GEN',chapter:1,verse:'1'},bookName:'Genesis',bookOrder:0,translation:'ENG',text:'Original English',note:'My own note',color:'#82AED6',collectionIds:[],tagIds:[],createdAt:'2026-12-24T00:00:00Z',updatedAt:'2026-12-24T00:00:00Z' };
const en={id:'en',name:'English',abbreviation:'ENG'},ta={id:'ta',name:'தமிழ்',abbreviation:'TAM'};
test('selected Bible switches suppress stale English verse text while resolving Tamil', async () => {
  const h=hookHarness();let selected='en';const pending={};
  const {useStudyPassage}=loader({react:h.hooks,
    '../bible/BibleProvider':{useBible:()=>({personal:{defaultTranslation:selected},translations:[en,ta]})},
    '../bible/readerData':{readerData:{books:async id=>[{id:'GEN',name:id==='ta'?'ஆதியாகமம்':'Genesis',chapters:[1]}],chapter:ref=>new Promise(resolve=>{pending[ref.translationId]=resolve;})}},
  })('src/study/useStudyPassage.ts');
  const render=()=>{const value=h.render(()=>useStudyPassage(source));h.effects();return value;};
  assert.equal(render().displayed.text,'');await flush();
  selected='ta';assert.equal(render().displayed.text,'');await flush();
  pending.en({verses:[{number:'1',text:'Stale English'}]});await flush();assert.equal(render().displayed.text,'');
  pending.ta({verses:[{number:'1',text:'தமிழ் வசனம்'}]});await flush();
  const current=render();assert.equal(current.displayed.text,'தமிழ் வசனம்');assert.equal(current.displayed.note,'My own note');assert.equal(current.loading,false);
});
function unavailableHarness(compatible=true) {
  const h=hookHarness(),Button=()=>null,Modal=()=>null,Marker=()=>null,calls=[];
  const translations=[ta,en];
  const {StudyUnavailableModal}=loader({react:h.hooks,
    '@react-navigation/native':{useNavigation:()=>({navigate:route=>calls.push(['navigate',route])})},
    '../settings/SettingsModal':{SettingsModal:Modal},'@/components/DesignText':{DesignText:Marker},'../i18n/controls':{AppButton:Button},
    '../i18n/AppLanguageProvider':{useAppLanguage:()=>({t:(key,values)=>translate('en-US',key,values)})},
    '../bible/BibleProvider':{useBible:()=>({translations,personal:{defaultTranslation:'ta'},select:id=>calls.push(['select',id])})},
    '../bible/readerData':{readerData:{books:async()=>compatible?[{id:'GEN',name:'Genesis',chapters:[1]}]:[],chapter:async()=>({verses:[{number:'1',text:'English verse'}]})}},
  })('src/study/StudyUnavailableModal.tsx');
  const render=()=>{const tree=h.render(()=>StudyUnavailableModal({visible:true,source,passage:{item:source,issue:'missingVerse',bibleName:'தமிழ்'},onDismiss:()=>calls.push(['dismiss']),onOpen:item=>calls.push(['open',item.reference.translationId]),onEdit:()=>calls.push(['edit'])}));h.effects();return tree;};
  return{render,calls,Button,Modal};
}
test('unavailable verse explains the cause and switches to a verified original Bible only after confirmation',async()=>{
  const h=unavailableHarness();let tree=h.render();assert.equal(h.calls.length,0);await flush();tree=h.render();
  assert.ok(find(tree,n=>typeof n.props?.children==='string'&&n.props.children.includes('different verse numbering')));
  find(tree,n=>n.type===h.Button&&n.props.children==='Switch to English').props.onPress();
  assert.deepEqual(h.calls,[['dismiss']]);
  find(tree,n=>n.type===h.Modal).props.onHidden();
  assert.deepEqual(h.calls,[['dismiss'],['select','en'],['open','en']]);
});
test('when every Bible lacks the verse, recovery opens the library while the note stays editable and cancel leaves selection alone',async()=>{
  const h=unavailableHarness(false);h.render();await flush();let tree=h.render();
  find(tree,n=>n.type===h.Button&&n.props.children==='Cancel').props.onPress();assert.deepEqual(h.calls,[['dismiss']]);
  find(tree,n=>n.type===h.Button&&n.props.children==='Edit Note').props.onPress();find(tree,n=>n.type===h.Modal).props.onHidden();assert.deepEqual(h.calls.slice(-2),[['dismiss'],['edit']]);
  find(tree,n=>n.type===h.Button&&n.props.children==='Manage Bibles').props.onPress();find(tree,n=>n.type===h.Modal).props.onHidden();assert.deepEqual(h.calls.slice(-2),[['dismiss'],['navigate','Library']]);
});
function cardHarness(issue = null) {
  const h = hookHarness(), Marker = () => null, Pressable = () => null, Menu = () => null, Recovery = () => null, calls = [];
  const displayed = { ...source, kind: 'bookmark', reference: { ...source.reference, translationId: 'ta' }, translation: 'TAM', bookName: 'ஆதியாகமம்', text: issue ? '' : 'தமிழ் வசனம்' };
  const original = { ...source, kind: 'bookmark', reference: { ...source.reference, translationId: 'removed-bible' } };
  const { StudyItemCard } = loader({ react: h.hooks,
    '@/src/i18n/AppLanguageProvider': { useAppLanguage: () => ({ t: (key, values) => translate('en-US', key, values), language: 'en-US' }) },
    'react-native': { Pressable, View: Marker },
    'react-native-paper': { Chip: Marker, Icon: Marker, Text: Marker, useTheme: () => ({ colors: {} }) },
    '@/components/DesignText': { DesignText: Marker }, '@/components/OverflowMenu': { OverflowMenu: Menu }, '@/components/alert/AlertModal': { AlertModal: Marker },
    './StudyProvider': { useStudy: () => ({ data: { collections: [], tags: [] }, remove: async () => {} }) },
    './useStudyPassage': { useStudyPassage: () => ({ loading: false, displayed, passage: { item: displayed, issue, bibleName: 'தமிழ்' } }) },
    './StudyUnavailableModal': { StudyUnavailableModal: Recovery },
  })('src/study/StudyItemCard.tsx');
  return { Pressable, Menu, Recovery, calls, render: () => h.render(() => StudyItemCard({ item: original, onOpen: item => calls.push(['open', item.reference.translationId]), onEdit: item => calls.push(['edit', item.id]) })) };
}
test('a card whose original Bible was deleted still opens its verse in the current Bible', () => {
  const h = cardHarness(), tree = h.render();
  const card = find(tree, node => node.type === h.Pressable);
  assert.equal(card.props.disabled, false); card.props.onPress();
  assert.deepEqual(h.calls, [['open', 'ta']]);
});
test('unavailable cards open recovery from both the body and verse menu instead of becoming disabled', () => {
  const h = cardHarness('missingVerse'); let tree = h.render();
  const card = find(tree, node => node.type === h.Pressable); assert.equal(card.props.disabled, false); card.props.onPress();
  tree = h.render(); assert.equal(find(tree, node => node.type === h.Recovery).props.visible, true);
  const open = find(tree, node => node.type === h.Menu).props.actions.find(action => action.key === 'open');
  assert.equal(open.disabled, false); open.onPress(); assert.deepEqual(h.calls, []);
});
