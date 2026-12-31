// Showers: now and then it rains, the light goes grey and the wet ground is easier to dig.
import { Rain } from '../world/rain.js';

const between = (a, b) => a + Math.random() * (b - a);
export const SOFT = 1.3; // how much faster you dig in wet ground; made up for play

export class Weather {
  constructor(play) {
    this.play = play;
    this.rain = new Rain(play.valley.scene);
    this.much = 0; // from 0, dry, to 1, pouring
    this.reset();
  }
  reset() { this.left = 0; this.much = 0; this.next = this.play.clock + between(55, 130); }
  get wet() { return this.much > 0.5; }
  tick(dt) {
    const { play } = this;
    if (this.left > 0) this.left -= dt;
    else if (play.clock > this.next && !play.danger && play.wild) {
      this.left = between(30, 45);
      this.next = play.clock + between(150, 260);
      play.fx.pop('Rain! The ground is soft and easy to dig', play.you.x, play.you.at.y + 2.6, play.you.z);
    }
    if (this.left <= 0 && this.much > 0.3 && this.much - dt * 0.35 <= 0.3) play.rainbow(); // as the sun comes out
    const to = this.left > 0 ? 1 : 0;
    this.much += Math.sign(to - this.much) * Math.min(Math.abs(to - this.much), dt * 0.35);
  }
  pose(t, camera) { this.rain.pose(t, this.much, camera.position); }
}
