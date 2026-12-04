# notebook vsts website

Static Astro site for the notebook vsts plugins. Its pages copy the owner's Claude Design canvas.

## Hard rule: plugins are screenshots only

The site shows each plugin as a static screenshot. Visitors cannot play, demo or click any plugin on the site.

- Show a plugin with `PluginShot` and its light + dark images in `src/assets/shots/`, listed in `src/lib/plugins.ts`.
- When a plugin's look changes in the design, re-capture its screenshots from the canvas's "plugin UIs" page.
- Never port plugin UI or logic to the site: no plugin components, knobs, piano rolls, audio, or Preact/React islands. This holds even when the plugin's artboard is interactive, or a page section in the design copies part of a plugin's UI. If unsure, leave it out and ask the owner.
