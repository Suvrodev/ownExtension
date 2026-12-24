import { initClock } from "./clock.js";
import { initFrame } from "./frame.js";
import { initModal } from "./bookmarkModal.js";
import { initBookmarkUI } from "./bookmarkUI.js";
import { initStorageBar } from "./storageBar.js";
import { init as initData } from "./bookmarkData.js";

import { initImportExport } from "./importExport.js";
import { initGithubUI } from "./githubUI.js";
import { initAvatar } from "./avatar.js";
import { initRoutine } from "./routine.js";
import { initSubjects } from "./subjects.js";
import { initBlocker } from "./blocker.js";
import { initAiButton } from "./aiButton.js";

initClock();
initFrame();
initModal();
initBookmarkUI();
initStorageBar();
initImportExport();
initData();
initGithubUI();
initAvatar();
initRoutine();
initSubjects();
initBlocker();
initAiButton();
