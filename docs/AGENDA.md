# Getting Started with Vein

Vein is a game engine built for creating rich 2D and 3D worlds in Blood, powered by the **Ichor** graphics engine.

See also: [Home](../README.md) · [Live Showcase](https://someh2705.github.io/Vein/)

## Why Vein

- **Built for clarity**: Organize your game into small, reusable data pieces and focused update steps that stay easy to read as your project grows.
- **Fast iteration**: Incremental checks finish in a fraction of a second, so you spend time crafting your game instead of waiting on builds.
- **Realistic visuals out of the box**: Ichor brings natural lighting, crisp reflections, and atmospheric depth to both 2D and 3D scenes.
- **Expressive physics**: Simulate rolling ocean buoyancy, rigid bodies, spinning gears, and jointed mechanisms with deterministic results.

## Showcases Included

- **Glass Room**: A reflective studio room highlighting glass refraction, brushed metals, and soft indirect light.
- **Nordic Dining**: A sunlit architectural interior you can glide through in real time.
- **Ocean Balls**: Thousands of floating and sinking objects tossed across rolling sunlit waves.
- **Coin Cascade**: A lively 2D physics machine with pouring coins, gears, and articulated arms.

## Example Structure

A Vein game wires plugins and update steps directly in a fluent chain, while scenes are authored in readable, type-checked Blood blocks with relative placement and non-destructive variants.

```blood
vein_app.Engine.new(move state)
    .add_plugin(.Physics2D(move physics_2d))
    .add_plugin(.Render2D(move render_2d))
    .add_systems(.FixedUpdate, [move_player, update_world])
    .add_system_if(.Update, vein_app.on_last_frame, capture_frame)
    .run_headless(ticks, 60u32)
```

## Running the Showcases

```sh
blood check
blood test
blood run --release glass_room.main
blood run --release nordic_dining.main
blood run --release ocean_balls.main
blood run --release coin_cascade.main
```
