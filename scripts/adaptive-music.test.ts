import test from 'node:test';
import assert from 'node:assert/strict';
import {AdaptiveMusicDirector,DEFAULT_MUSIC_CONFIG,resolveMusicProfile,validateMusicConfig,type MusicContext} from '../apps/web/src/adaptiveMusic';
const context=(weather:MusicContext['weather'],period:MusicContext['period']='midday'):MusicContext=>({weather,period,rain:0,visibility:1});
test('specific profiles and explicit priorities resolve deterministically',()=>{
 assert.equal(resolveMusicProfile(DEFAULT_MUSIC_CONFIG,context('storm','night')).profile?.id,'rain-night');
 assert.equal(resolveMusicProfile(DEFAULT_MUSIC_CONFIG,context('storm')).profile?.id,'storm');
 assert.equal(resolveMusicProfile(DEFAULT_MUSIC_CONFIG,context('clear','night')).profile?.id,'night');
 assert.ok(validateMusicConfig(DEFAULT_MUSIC_CONFIG));
 const bad=structuredClone(DEFAULT_MUSIC_CONFIG);bad.tracks[0]!.url='https://example.org/track.mp3';assert.equal(validateMusicConfig(bad),false);
});
test('weather changes must persist and respect profile and track minimums',()=>{
 const c={...structuredClone(DEFAULT_MUSIC_CONFIG),stabilitySeconds:5,minProfileSeconds:10,minTrackSeconds:15};
 const d=new AdaptiveMusicDirector(c,()=>0);
 assert.equal(d.update(context('clear'),0).changed,true);
 d.nextTrack(0);
 assert.equal(d.update(context('storm'),2).changed,false);
 assert.equal(d.update(context('clear'),4).changed,false);
 assert.equal(d.update(context('storm'),6).changed,false);
 assert.equal(d.update(context('storm'),12).changed,false);
 assert.equal(d.update(context('storm'),16).profile?.id,'storm');
});
test('track selection avoids repeats and falls back when assets fail',()=>{
 const c=structuredClone(DEFAULT_MUSIC_CONFIG);c.history=1;
 const d=new AdaptiveMusicDirector(c,()=>0);d.update(context('clear'),0);
 const first=d.nextTrack(0)!;assert.notEqual(d.nextTrack(1)?.id,first.id);
 const storm=new AdaptiveMusicDirector(c,()=>0);storm.update(context('storm'),0);
 assert.equal(storm.nextTrack(0,new Set(['ambient']))?.id,'bard');
 assert.equal(storm.nextTrack(1,new Set(['ambient','bard','town'])),undefined);
});
