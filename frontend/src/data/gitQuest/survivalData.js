// Mixed challenge waves + Boss wave for Game 4: Git Survival Challenge.
// Challenge types: "command-id", "command-order", "output-prediction", "troubleshooting", "boss".
// Level 1: Beginner | Level 2: Intermediate | Level 3: Advanced.

export const SURVIVAL_LEVELS = {
  "level-1": {
    lives: 3,
    timeLimitSec: 150,
    waves: [
      {
        id: "sv1-w1",
        challengeType: "command-id",
        title: "Accidental File Edit",
        situation: "You accidentally broke `index.html` locally (unstaged) and want to safely restore the last committed version without touching other files.",
        prompt: "Which command safely restores `index.html`?",
        options: [
          "git reset --hard HEAD~1",
          "git restore index.html",
          "git rm index.html",
          "git clean -fd",
        ],
        answer: 1,
        explanation:
          "Safe: `git restore index.html` discards only your unstaged edits in `index.html`. `reset --hard HEAD~1` would wipe your last commit too.",
      },
      {
        id: "sv1-w2",
        challengeType: "output-prediction",
        title: "Uninitialized Folder Check",
        situation: "You open a brand-new project folder and run `git status` before running `git init`.",
        prompt: "What does Git report?",
        options: [
          "On branch main — nothing to commit",
          "fatal: not a git repository (or any of the parent directories): .git",
          "Initialized empty Git repository",
          "Untracked files: .git",
        ],
        answer: 1,
        explanation:
          "Without a `.git` folder, Git refuses repository commands with `fatal: not a git repository`.",
      },
      {
        id: "sv1-w3",
        challengeType: "command-order",
        title: "Safe First Snapshot",
        situation: "You need to initialize a fresh repository, stage your files, and record the root commit.",
        prompt: "Order the commands to save your initial snapshot safely:",
        items: ['git commit -m "init"', "git init", "git add ."],
        correctOrder: ["git init", "git add .", 'git commit -m "init"'],
        explanation:
          "Initialize `.git` first, stage changes with `git add .`, then commit the staged snapshot.",
      },
      {
        id: "sv1-w4",
        challengeType: "troubleshooting",
        title: "Deleted File Recovery",
        situation: "You deleted a tracked file `config.json` in your file explorer by mistake before committing.",
        prompt: "How do you bring `config.json` back safely from your latest commit?",
        options: [
          "git restore config.json",
          "git commit -m 'fix'",
          "git init",
          "git push --force",
        ],
        answer: 0,
        explanation:
          "Safe: `git restore config.json` pulls the last committed copy of `config.json` back into your working directory.",
      },
      {
        id: "sv1-boss",
        challengeType: "boss",
        isBoss: true,
        title: "Mini Boss: Clean First Release",
        situation: "You modified `app.js` and also have a temporary `notes.tmp` file untracked in the same folder.",
        prompt: "Which command sequence commits `app.js` WITHOUT accidentally committing `notes.tmp`?",
        options: [
          "git add . -> git commit -m 'Release'",
          "git add app.js -> git commit -m 'Release'",
          "git commit -a -> git push",
          "git reset --hard -> git commit -m 'Release'",
        ],
        answer: 1,
        explanation:
          "Safe: targeting `git add app.js` stages only `app.js`, keeping untracked `notes.tmp` out of repository history.",
      },
    ],
  },

  "level-2": {
    lives: 3,
    timeLimitSec: 135,
    waves: [
      {
        id: "sv2-w1",
        challengeType: "output-prediction",
        title: "Creating & Switching Branches",
        situation: "You are on `main` (with 1 commit) and run `git switch -c feature/ui`.",
        prompt: "What does Git output?",
        options: [
          "Switched to branch 'main'",
          "Switched to a new branch 'feature/ui'",
          "fatal: invalid reference: feature/ui",
          "Deleted branch feature/ui",
        ],
        answer: 1,
        explanation:
          "`git switch -c` creates the new branch pointer and moves `HEAD` onto it cleanly.",
      },
      {
        id: "sv2-w2",
        challengeType: "command-id",
        title: "Inspect Remote Without Merging",
        situation: "You want to download teammates' commits from `origin` to review them before touching your current branch.",
        prompt: "Which command is safe and leaves your working files untouched?",
        options: ["git pull", "git fetch", "git merge origin/main", "git reset --hard origin/main"],
        answer: 1,
        explanation:
          "Safe: `git fetch` updates remote-tracking refs without altering your working directory or merging automatically.",
      },
      {
        id: "sv2-w3",
        challengeType: "command-order",
        title: "Merge & Cleanup Sequence",
        situation: "`feature` is ready and tested. You are currently on `feature`.",
        prompt: "Order the commands to merge `feature` into `main` and remove `feature` safely:",
        items: ["git branch -d feature", "git merge feature", "git switch main"],
        correctOrder: ["git switch main", "git merge feature", "git branch -d feature"],
        explanation:
          "Switch to the receiving branch (`main`), merge `feature`, then safely delete `feature` with `-d`.",
      },
      {
        id: "sv2-w4",
        challengeType: "troubleshooting",
        title: "Committed to Wrong Branch Locally",
        situation: "You made 1 local commit on `main` (unpushed) that belongs on a new `feature/api` branch.",
        prompt: "Which action preserves your commit on `feature/api` and resets `main` safely?",
        options: [
          "Run `git branch feature/api` first, then `git reset --hard HEAD~1` on `main`",
          "Run `git reset --hard HEAD~1` first, then `git branch feature/api`",
          "Run `git push --force origin main`",
          "Delete `.git`",
        ],
        answer: 0,
        explanation:
          "Safe: creating `feature/api` BEFORE resetting `main` keeps your commit anchored so no work is orphaned.",
      },
      {
        id: "sv2-boss",
        challengeType: "boss",
        isBoss: true,
        title: "Boss Wave: Dirty Working Tree + Team Push",
        situation: "You need to create `feat/nav`, stage changes, commit, and push with upstream tracking.",
        prompt: "Order the complete safe team workflow:",
        items: [
          "git push -u origin feat/nav",
          "git switch -c feat/nav",
          'git commit -m "Add nav"',
          "git add .",
        ],
        correctOrder: [
          "git switch -c feat/nav",
          "git add .",
          'git commit -m "Add nav"',
          "git push -u origin feat/nav",
        ],
        explanation:
          "Create and switch to `feat/nav`, stage changes, commit, then push with `-u` to configure upstream tracking.",
      },
    ],
  },

  "level-3": {
    lives: 3,
    timeLimitSec: 120,
    waves: [
      {
        id: "sv3-w1",
        challengeType: "command-id",
        title: "Shared Branch Undo Choice",
        situation: "A faulty commit `8a2f1c0` was already pushed to shared `main` and teammates pulled it.",
        prompt: "Between `revert`, `reset`, and `restore`, which command safely undoes `8a2f1c0`?",
        options: [
          "git reset --hard 8a2f1c0~1",
          "git revert 8a2f1c0",
          "git restore .",
          "git clean -fd",
        ],
        answer: 1,
        explanation:
          "Safe: `git revert` adds a new commit that reverses `8a2f1c0` without rewriting shared history. `reset --hard` would force a destructive rewrite.",
      },
      {
        id: "sv3-w2",
        challengeType: "output-prediction",
        title: "Detached HEAD Recovery",
        situation: "You checked out commit `5c9e1a0`, made a fix commit `9d2b4f1`, and see `HEAD detached at 9d2b4f1`.",
        prompt: "What happens if you run `git switch -c rescue-fix` right now?",
        options: [
          "Your commit `9d2b4f1` is discarded",
          "A new branch `rescue-fix` is created at `9d2b4f1`, saving your work",
          "Git resets `main` back to `5c9e1a0`",
          "Git deletes the remote repository",
        ],
        answer: 1,
        explanation:
          "Safe: creating a branch from detached `HEAD` attaches a permanent branch reference to your commit.",
      },
      {
        id: "sv3-w3",
        challengeType: "command-order",
        title: "Merge Conflict Resolution",
        situation: "A merge paused with conflict markers in `styles.css`.",
        prompt: "Order the exact steps to resolve the conflict and finish the merge:",
        items: ["git commit", "Edit markers in styles.css", "git add styles.css"],
        correctOrder: ["Edit markers in styles.css", "git add styles.css", "git commit"],
        explanation:
          "Clean out `<<<<<<<`, `=======`, `>>>>>>>` markers first, stage the resolved file, then commit the merge.",
      },
      {
        id: "sv3-w4",
        challengeType: "troubleshooting",
        title: "Lost Commit After Hard Reset",
        situation: "You accidentally ran `git reset --hard HEAD~2` locally and those 2 commits vanished from `git log`.",
        prompt: "Which command lets you find the lost commit hashes to recover them?",
        options: ["git reflog", "git diff --staged", "git restore .", "git fetch --prune"],
        answer: 0,
        explanation:
          "Safe: `git reflog` records every local `HEAD` movement so you can recover commits via `git reset --hard <hash>` or `git switch -c rescue <hash>`.",
      },
      {
        id: "sv3-boss",
        challengeType: "boss",
        isBoss: true,
        title: "Final Boss: Rejected Push on Shared Branch",
        situation:
          "`git push origin main` was rejected (`fetch first`) because a teammate pushed a PR before you.",
        prompt: "Which action safely integrates your teammate's commits without overwriting shared history?",
        options: [
          "git push --force origin main",
          "git pull --rebase origin main && git push origin main",
          "git reset --hard HEAD~1",
          "git merge --abort",
        ],
        answer: 1,
        explanation:
          "Safe: pulling first (`--rebase` or merge) preserves your teammate's commits before your push advances `origin/main`. `--force` on `main` would erase their work.",
      },
    ],
  },
};
