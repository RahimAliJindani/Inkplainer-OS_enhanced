// Run with node --test studio/test.cjs. No browser dependencies.
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const elements={};
const ctx=new Proxy({measureText:s=>({width:s.length*25})},{get:(o,k)=>o[k]||(()=>{})});
function element(){
  return {getContext:()=>ctx,scrollIntoView(){},replaceChildren(...children){this.children=children}};
}
const env=vm.createContext({document:{getElementById:id=>elements[id]??=element(),createElement:element}});
const run=code=>vm.runInContext(code,env);
run(fs.readFileSync(__dirname+'/studio.js','utf8'));
test('38 second preset assigns boundaries to the next scene',()=>{
  assert.equal(run('total()'),38);
  [0,3,7,11,16,21,26,33].forEach((t,i)=>assert.equal(run('locate('+t+')[0]'),i));
  assert.equal(run('locate(38)[1]'),1);
});
test('moving, adding and deleting scenes retain timing',()=>{
  elements.right.onclick();assert.equal(run('scenes[1].seconds'),3);
  elements.left.onclick();elements.add.onclick();assert.equal(run('total()'),43);
  elements.remove.onclick();assert.equal(run('total()'),38);
});
test('validate project and AI responses',()=>{
  assert.equal(run('validate(JSON.parse(JSON.stringify(scenes))).length'),8);
  for(const duration of [-1,0,99,2.5])assert.throws(()=>run('validate([{title:"",caption:"",seconds:'+duration+'}])'));
  assert.throws(()=>run('validate([])'));
});
test('all frames accept each reveal and finished state',()=>{
  run('for(const s of scenes)s.img={width:972,height:747};for(let i=0;i<=380;i++)render(i/10)');
  assert.match(elements.clock.textContent,/38.0/);
});

test('upload budget rejects oversized batches',()=>{
  assert.throws(()=>run('fileBudget([{size:6000000},{size:3000000}],8000000)'));
  run('fileBudget([{size:8000000}],8000000)');
});
test('drawing inputs must be embedded images',async()=>{
  await assert.rejects(run('image("https://example.org/logo.png")'));
  await assert.rejects(run('image("data:image/svg+xml;base64,QQ==")'));
});
