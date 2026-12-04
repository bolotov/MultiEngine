import { assert } from "../deps.ts";
import { PhysicsEngine } from "../core/Physics.ts";
import { Player } from "../core/entities/Player.ts";
import { Registry } from "../core/world/Registry.ts";
import { World } from "../core/world/World.ts";
import { UserIntents } from "../core/Input.ts";
import { Camera, ProjectionType } from "../core/types.ts";
import { ProjectionSystem } from "../core/math/ProjectionSystem.ts";
import { Vector3 } from "../core/math/Vector3.ts";

function createIntents(overrides: Partial<UserIntents>): UserIntents {
  return {
    moveForward: false,
    moveBackward: false,
    strafeLeft: false,
    strafeRight: false,
    moveUp: false,
    moveDown: false,
    moveLeft: false,
    moveRight: false,
    moveNW: false,
    moveNE: false,
    moveSW: false,
    moveSE: false,
    jump: false,
    run: false,
    interact: false,
    toggleConsole: false,
    toggleProjection: false,
    zoomDelta: 0,
    ...overrides,
  };
}

Deno.test("Isometric movement follows screen directions at each view angle", () => {
  for (
    const yaw of [
      Math.PI / 4,
      (3 * Math.PI) / 4,
      (5 * Math.PI) / 4,
      (7 * Math.PI) / 4,
    ]
  ) {
    const world = new World(20, 20, 8);
    const player = new Player(new PhysicsEngine(new Registry()));
    player.position.set(10, 10, 0);
    const pitch = -0.615;
    const forwardX = -Math.cos(pitch) * Math.sin(yaw);
    const forwardY = Math.cos(pitch) * Math.cos(yaw);
    const forwardZ = Math.sin(pitch);
    const camera: Camera = {
      position: new Vector3(
        10 - forwardX * 500,
        10 - forwardY * 500,
        -forwardZ * 500,
      ),
      rotation: new Vector3(pitch, yaw, 0),
      zoom: 1,
      fov: 60,
      projection: ProjectionType.Isometric,
      isMathProper: true,
    };
    const start = ProjectionSystem.project(player.position, camera, 800, 600)!;
    player.handleInput(
      createIntents({ moveForward: true }),
      { x: 0, y: 0 },
      world,
      true,
      yaw,
    );
    const end = ProjectionSystem.project(player.position, camera, 800, 600)!;

    const dx = player.position.x - 10;
    const dy = player.position.y - 10;
    const screenUpX = -Math.sin(yaw);
    const screenUpY = Math.cos(yaw);
    const screenRightX = Math.cos(yaw);
    const screenRightY = Math.sin(yaw);

    assert.assert(
      dx * screenUpX + dy * screenUpY < 0,
      `W did not move screen-down at yaw ${yaw}`,
    );
    assert.assert(
      Math.abs(dx * screenRightX + dy * screenRightY) < 1e-6,
      `Forward drifted sideways at yaw ${yaw}`,
    );
    assert.assert(
      end.y > start.y,
      `W appeared screen-up at yaw ${yaw}`,
    );
    const facingX = -Math.sin(player.rotation.y);
    const facingY = Math.cos(player.rotation.y);
    assert.assert(
      dx * facingX + dy * facingY > 0,
      `Player faced opposite the movement direction at yaw ${yaw}`,
    );
  }
});

Deno.test("Isometric backward moves opposite forward", () => {
  const world = new World(20, 20, 8);
  const makePlayer = () => {
    const player = new Player(new PhysicsEngine(new Registry()));
    player.position.set(10, 10, 0);
    return player;
  };
  const forward = makePlayer();
  const backward = makePlayer();

  forward.handleInput(
    createIntents({ moveForward: true }),
    { x: 0, y: 0 },
    world,
    true,
    Math.PI / 4,
  );
  backward.handleInput(
    createIntents({ moveBackward: true }),
    { x: 0, y: 0 },
    world,
    true,
    Math.PI / 4,
  );

  assert.assert(
    (forward.position.x - 10) * (backward.position.x - 10) < 0,
    "Forward and backward did not move in opposite directions",
  );
  assert.assert(
    (forward.position.y - 10) * (backward.position.y - 10) < 0,
    "Forward and backward did not move in opposite directions",
  );
});

Deno.test("Isometric numpad left and right follow the view's horizontal axis", () => {
  for (
    const [intent, expectedSign] of [["moveLeft", -1], [
      "moveRight",
      1,
    ]] as const
  ) {
    const world = new World(20, 20, 8);
    const player = new Player(new PhysicsEngine(new Registry()));
    player.position.set(10, 10, 0);
    player.handleInput(
      createIntents({ [intent]: true }),
      { x: 0, y: 0 },
      world,
      true,
      Math.PI / 4,
    );

    const horizontal = player.position.x + player.position.y - 20;
    assert.assert(
      horizontal * expectedSign > 0,
      `${intent} moved in the wrong screen direction`,
    );
  }
});
