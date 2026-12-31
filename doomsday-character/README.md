# Doomsday character starter package

Extracted from the supplied Gemini response. The Python source passes Python syntax parsing only; Blender execution, renders, rigging, GLB exports and animation quality have not been verified. This is an original Sovereign Architect prototype, not an authorized Doctor Doom asset.

Run only in a separate Blender project: the script resets the Blender scene to factory settings multiple times. Review it before execution.

From the extracted project directory in PowerShell, use (replace path with installed version):

```powershell
& "C:\Program Files\Blender Foundation\Blender 4.2\blender.exe" --background --python-exit-code 1 --python .\source\build_doomsday_character.py
```

Expected generated output directories: models/, renders/, documentation/, textures/. These outputs are not included in the ZIP. The TypeScript file is a reference example, not a drop-in replacement for the existing Angular scroll engine. It uses hardcoded stage positions; adapt to measured HTML anchors and preserve theme/scroll state.

Before deployment, verify actual clip names and durations, model bounds, render framing, animation quality, supported Blender exporter/render formats, and usage rights. The source's rights claim is not proof of authorization.
