---
description: Crea un git worktree en .worktrees/<nombre>
---

Ejecuta ÚNICAMENTE este comando de shell y nada más. No cambies de directorio. No ejecutes ningún otro comando. No hagas nada adicional.

git worktree add ".worktrees/<nombre>"

El argumento recibido es: $ARGUMENTS

Deriva `<nombre>` a partir de ese argumento:
- Si el argumento es un nombre válido para una carpeta/rama (sin espacios ni caracteres problemáticos), úsalo tal cual.
- Si contiene espacios o caracteres no seguros, conviértelo a un slug seguro: minúsculas, reemplaza espacios y caracteres no alfanuméricos por `-`, elimina guiones repetidos o al inicio/fin. Por ejemplo, `nueva feature` → `nueva-feature`.
- Si el argumento está vacío, no ejecutes ningún comando e informa que falta el nombre.

Sustituye `<nombre>` por el resultado y ejecuta exactamente el comando anterior. Después de ejecutarlo, responde solo con el resultado.
