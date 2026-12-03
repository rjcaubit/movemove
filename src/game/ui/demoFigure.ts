import * as Phaser from 'phaser';
import { FIG, frontSkeleton, NEUTRAL_POSE, type Skeleton } from '../../shared/figurePoses.ts';

/** Render the shared exercise demonstration in the Phaser guided session. */
export class DemoFigure {
  readonly container: Phaser.GameObjects.Container;
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly head: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene, x: number, y: number, private readonly color = 0x4cd964) {
    this.graphics = scene.add.graphics();
    this.head = scene.add.circle(0, 0, FIG.HEAD_R, 0x000000, 0).setStrokeStyle(3, color, 1);
    this.container = scene.add.container(x, y, [this.graphics, this.head]).setDepth(50);
    this.setSkeleton(frontSkeleton(NEUTRAL_POSE));
  }

  setSkeleton(pose: Skeleton): void {
    const graphics = this.graphics;
    graphics.clear();
    for (const [lines, opacity] of [[pose.far, .35], [pose.near, 1]] as const) {
      graphics.lineStyle(4, this.color, opacity);
      for (const [first, ...rest] of lines) {
        if (!first) continue;
        graphics.beginPath();
        graphics.moveTo(first.x, first.y);
        for (const point of rest) graphics.lineTo(point.x, point.y);
        graphics.strokePath();
      }
    }
    graphics.fillStyle(this.color, 1);
    for (const joint of pose.joints) graphics.fillCircle(joint.x, joint.y, 3);
    this.head.setPosition(pose.head.x, pose.head.y);
  }

  destroy(): void {
    this.container.destroy();
  }
}
