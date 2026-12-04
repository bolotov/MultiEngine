import { Vector3 } from "./Vector3.ts";

/**
 * High-performance, functional particle state.
 * Quake-II style: Simple Newtonian physics + TTL (Time to Live).
 */
export interface Particle {
  pos: Vector3;
  vel: Vector3;
  color: string;
  size: number;
  ttl: number;     // Remaining life in seconds
  maxTtl: number;
  type: "spark" | "smoke" | "blood";
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private maxParticles = 2000;

  /**
   * Spawns an explosion of particles at the given location.
   */
  public spawnExplosion(pos: Vector3, count: number, type: "spark" | "smoke" | "blood" = "spark"): void {
    const colors = {
      spark: "#ff5",
      smoke: "#888",
      blood: "#a00"
    };

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) return;

      const speed = type === "smoke" ? 1.0 : 5.0;

      this.particles.push({
        pos: pos.clone(),
        vel: new Vector3(
          (Math.random() - 0.5) * speed,
          (Math.random() - 0.5) * speed,
          (Math.random() * speed)
        ),
        color: colors[type],
        size: type === "smoke" ? (2 + Math.random() * 4) : (1 + Math.random() * 2),
        ttl: type === "smoke" ? (1.0 + Math.random() * 1.0) : (0.4 + Math.random() * 0.4),
        maxTtl: type === "smoke" ? 2.0 : 0.8,
        type
      });
    }
  }

  /**
   * Updates all active particles.
   */
  public update(dt: number): void {
    const gravity = 9.81;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.ttl -= dt;

      if (p.ttl <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      // Simple physics: pos += vel * dt
      p.pos.x += p.vel.x * dt;
      p.pos.y += p.vel.y * dt;
      p.pos.z += p.vel.z * dt;

      // Type-specific logic
      if (p.type === "smoke") {
        p.vel.z += gravity * 0.2 * dt; // Smoke rises
        p.size += dt * 2; // Smoke expands
      } else {
        p.vel.z -= gravity * dt; // Sparks/Blood fall
      }

      // Drag
      const drag = p.type === "smoke" ? 0.90 : 0.98;
      p.vel.multiplyScalar(drag);
    }
  }

  public getActiveParticles(): readonly Particle[] {
    return this.particles;
  }

  public setMaxParticles(count: number): void {
    this.maxParticles = count;
    // Trim if necessary
    if (this.particles.length > count) {
      this.particles.splice(count);
    }
  }
}
