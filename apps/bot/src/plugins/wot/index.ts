import type { DixtPlugin } from "dixt";
import { clanCommand } from "./commands/clan.js";
import { feedbackCommand } from "./commands/feedback.js";
import { followCommand } from "./commands/follow.js";
import { mapsCommand } from "./commands/maps.js";
import { playerCommand } from "./commands/player.js";
import { tankCommand } from "./commands/tank.js";

/**
 * The WoT plugin: unicum.gg's slash commands. Each command lives in its own file
 * under `commands/` and is registered here.
 */
const wotPlugin: DixtPlugin = () => ({
  name: "wot",
  commands: [
    playerCommand,
    clanCommand,
    tankCommand,
    mapsCommand,
    feedbackCommand,
    followCommand,
  ],
});

export default wotPlugin;
