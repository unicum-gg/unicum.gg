// The project's checks are type checking and ESLint. These are what neither
// can see: the locale tree, which is 27 folders of generated JSON no
// reviewer reads, where a missing key or a dropped `{placeholder}` only ever
// surfaces on the page, in a language nobody on the team speaks; and a
// player's crests copied field by field, where a forgotten one compiles.
// The layout check is the third: where every other test of the monorepo is
// allowed to live, so none is written somewhere no script runs it.
import { crestsTests } from "./validation/crests";
import { layoutTests } from "./validation/layout";
import { localesTests } from "./validation/locales";

localesTests();
crestsTests();
layoutTests();
