const test=require('node:test'),assert=require('node:assert/strict');
const {releaseNumber,newerTag,releaseCandidate}=require('../src/updates');
test('strict release tags and numeric ordering',()=>{
 for(const tag of ['v1.4.0-beta/evil','v01.1.1','v2.0.1-rc1','<script>',null])assert.equal(releaseNumber(tag),null);
 assert(newerTag('v1.10.0','v1.9.1'));
 assert(newerTag('v1.4.0','v1.4.0-beta'));
});
test('ignore drafts, older and mismatched prereleases',()=>{
 const tag=(tag_name,prerelease=false,draft=false)=>({tag_name,prerelease,draft});
 const list=[tag('v1.3.0'),tag('v3.0.0',false,true),tag('v9.0.0',true),tag('v1.7.0-beta',true)];
 assert.equal(releaseCandidate(list,'stable'),'');
 assert.equal(releaseCandidate(list,'beta'),'v1.7.0-beta');
 assert.equal(releaseCandidate([...list,tag('v1.6.1')],'stable'),'v1.6.1');
});
