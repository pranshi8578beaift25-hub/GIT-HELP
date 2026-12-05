// Realistic Git mystery scenarios for Game 3: Git Mystery Puzzles.
// Level 1: Beginner | Level 2: Intermediate | Level 3: Advanced.

export const MYSTERY_PUZZLES_LEVELS = {
  "level-1": {
    timeLimitSec: 150,
    cases: [
      {
        id: "mp1-case1",
        category: "Staging & Unstaging",
        title: "The Phantom Build Folder",
        situation:
          "You ran `git add .` and noticed `.env` and `dist/bundle.js` appeared under `Changes to be committed`. You have NOT committed yet.",
        terminalOutput:
          "$ git status\nChanges to be committed:\n  new file:   .env\n  new file:   dist/bundle.js\n  modified:   src/App.jsx",
        question: "Which command unstages `.env` without deleting it from your disk?",
        options: [
          "git restore --staged .env",
          "git rm -f .env",
          "git reset --hard HEAD",
          "git clean -fd",
        ],
        answer: 0,
        basePoints: 120,
        hints: [
          "You want to remove `.env` from the staging area, NOT from your computer.",
          "Look at `git restore` with the flag targeting the staging area (`--staged`).",
        ],
        explanation:
          "`git restore --staged .env` removes `.env` from the staging area while keeping your local file intact; add `.env` to `.gitignore` afterward.",
      },
      {
        id: "mp1-case2",
        category: "Working Tree & Uncommitted Changes",
        title: "Accidental Edit in README",
        situation:
          "You accidentally deleted half of `README.md` while testing an editor shortcut. The change is unstaged and not committed.",
        terminalOutput:
          "$ git status\nOn branch main\nChanges not staged for commit:\n  modified:   README.md",
        question: "Which command discards the unstaged edits in `README.md` and restores the last committed version?",
        options: [
          "git restore README.md",
          "git revert README.md",
          "git rm README.md",
          "git branch -d README.md",
        ],
        answer: 0,
        basePoints: 120,
        hints: [
          "You want to throw away uncommitted working-tree edits in a single file.",
          "`git revert` is for commits, whereas `git restore` works on files.",
        ],
        explanation:
          "`git restore README.md` discards unstaged working-directory changes and restores the file from `HEAD`.",
      },
      {
        id: "mp1-case3",
        category: "Incorrect Branch Operations",
        title: "Committed to Wrong Branch Locally",
        situation:
          "You made one local commit on `main` (not pushed yet) that actually belongs on a new `feature/auth` branch.",
        terminalOutput:
          "$ git status\nOn branch main\nYour branch is ahead of 'origin/main' by 1 commit.",
        question: "How do you move that commit onto `feature/auth` and put `main` back cleanly?",
        options: [
          "`git branch feature/auth` then `git reset --hard HEAD~1`",
          "`git reset --hard HEAD~1` then `git branch feature/auth`",
          "`git push --force origin main`",
          "`git revert HEAD` and delete `main`",
        ],
        answer: 0,
        basePoints: 130,
        hints: [
          "If you reset `main` BEFORE creating the branch, you will lose the commit pointer.",
          "Anchor the commit on `feature/auth` first, then move `main` back one commit.",
        ],
        explanation:
          "`git branch feature/auth` saves the commit on the new branch; then `git reset --hard HEAD~1` moves `main` back to `origin/main`.",
      },
      {
        id: "mp1-case4",
        category: "Staging & Untracked Files",
        title: "The Ignored New Stylesheet",
        situation:
          "You created `styles.css` and immediately ran `git commit -m \"Add styles\"`, but Git refused to create a commit.",
        terminalOutput:
          "$ git commit -m \"Add styles\"\nOn branch main\nUntracked files:\n  styles.css\nnothing added to commit but untracked files present",
        question: "Why did Git refuse to commit, and what fixes it?",
        options: [
          "`styles.css` is untracked; stage it with `git add styles.css` before committing",
          "Commit messages cannot include spaces",
          "You must run `git init` before every commit",
          "Git only commits JavaScript files automatically",
        ],
        answer: 0,
        basePoints: 120,
        hints: [
          "Look at the status line: `Untracked files`.",
          "New files must enter the staging area before `git commit` can snapshot them.",
        ],
        explanation:
          "`git commit` only snapshots staged changes; running `git add styles.css` puts the new file into the staging area.",
      },
    ],
  },

  "level-2": {
    timeLimitSec: 135,
    cases: [
      {
        id: "mp2-case1",
        category: "Merge Conflicts",
        title: "The Clash in config.js",
        situation:
          "You merged `feature/api` into `main` and Git paused with a conflict in `config.js`. You edited `config.js` to keep the right code and removed all `<<<<<<<`, `=======`, `>>>>>>>` markers.",
        terminalOutput:
          "$ git status\nUnmerged paths:\n  both modified:   config.js",
        question: "What are the exact next steps to complete the merge?",
        options: [
          "Run `git add config.js` and then `git commit`",
          "Run `git merge --abort`",
          "Run `git pull --force`",
          "Run `git switch main`",
        ],
        answer: 0,
        basePoints: 140,
        hints: [
          "Git needs confirmation that `config.js` is resolved.",
          "Stage the resolved file, then finalize the paused merge commit.",
        ],
        explanation:
          "Staging a conflicted file (`git add config.js`) marks the conflict resolved; `git commit` records the merge commit.",
      },
      {
        id: "mp2-case2",
        category: "Detached HEAD",
        title: "Commit Without a Branch",
        situation:
          "You checked out an older commit hash to test a regression, fixed a bug, and committed it—only to notice you are in `detached HEAD` state.",
        terminalOutput:
          "$ git status\nHEAD detached at 4b8d0e1\nnothing to commit, working tree clean",
        question: "How do you rescue commit `4b8d0e1` so switching back to `main` won't orphan it?",
        options: [
          "Run `git switch -c hotfix/rescue` immediately",
          "Run `git switch main` first, then run `git status`",
          "Run `git init`",
          "Run `git clean -fd`",
        ],
        answer: 0,
        basePoints: 140,
        hints: [
          "Right now `HEAD` points directly to `4b8d0e1` with no branch label.",
          "Create a new branch right where `HEAD` is pointing.",
        ],
        explanation:
          "`git switch -c hotfix/rescue` creates a branch pointing at `4b8d0e1`, keeping your commit safely attached.",
      },
      {
        id: "mp2-case3",
        category: "Working Tree & Branch Switching",
        title: "Overwritten by Checkout",
        situation:
          "You have half-finished edits in `index.js` on `feature/ui`, and Git blocks you from switching to `main` to check a bug.",
        terminalOutput:
          "$ git switch main\nerror: Your local changes to the following files would be overwritten by checkout:\n\tindex.js\nPlease commit your changes or stash them before you switch branches.",
        question: "What is the cleanest way to switch to `main` without losing or prematurely committing your edits?",
        options: [
          "Run `git stash`, switch to `main`, then `git stash pop` when you return",
          "Run `git reset --hard HEAD`",
          "Run `git rm index.js`",
          "Delete `.git/index`",
        ],
        answer: 0,
        basePoints: 140,
        hints: [
          "You want to temporarily shelve dirty edits without creating a commit.",
          "Look at Git's built-in shelf command.",
        ],
        explanation:
          "`git stash` saves dirty working edits cleanly so you can switch branches and restore them later with `git stash pop`.",
      },
      {
        id: "mp2-case4",
        category: "Remote Tracking & Branches",
        title: "Missing Teammate Branch",
        situation:
          "A teammate just pushed a new branch `hotfix/nav` to GitHub, but your local terminal claims it doesn't exist.",
        terminalOutput:
          "$ git switch hotfix/nav\nfatal: invalid reference: hotfix/nav",
        question: "Why did Git report an invalid reference, and what should you run first?",
        options: [
          "Local Git hasn't synced new remote refs yet; run `git fetch origin` first",
          "`git switch` cannot open remote branches; run `git init`",
          "The branch was deleted on GitHub automatically",
          "Run `git commit --amend`",
        ],
        answer: 0,
        basePoints: 140,
        hints: [
          "Your local `.git` doesn't query GitHub automatically when running `git switch`.",
          "Download updated remote-tracking refs without modifying your current branch.",
        ],
        explanation:
          "`git fetch origin` downloads new remote-tracking branches (`origin/hotfix/nav`) so `git switch hotfix/nav` can check it out.",
      },
    ],
  },

  "level-3": {
    timeLimitSec: 120,
    cases: [
      {
        id: "mp3-case1",
        category: "Missing Commits & Reflog",
        title: "The Hard Reset Panic",
        situation:
          "You ran `git reset --hard HEAD~2` locally and wiped two hours of committed work from `git log`.",
        terminalOutput:
          "$ git log --oneline\n1a2b3c4 Base setup",
        question: "Which command reveals the lost commit hashes so you can reset back to them?",
        options: ["git reflog", "git status -v", "git diff HEAD", "git branch -a"],
        answer: 0,
        basePoints: 160,
        hints: [
          "`git log` only shows commits reachable from current branch tips.",
          "Git maintains a separate local history of every `HEAD` movement.",
        ],
        explanation:
          "`git reflog` records previous `HEAD` targets (like `HEAD@{1}`), letting you run `git reset --hard <hash>` or `git switch -c rescue <hash>`.",
      },
      {
        id: "mp3-case2",
        category: "Remote Tracking & Push Issues",
        title: "Push Rejected (Non-Fast-Forward)",
        situation:
          "You committed on `main` and ran `git push origin main`, but a teammate merged another PR right before you.",
        terminalOutput:
          "! [rejected] main -> main (fetch first)\nerror: failed to push some refs to 'origin'\nhint: Updates were rejected because the remote contains work that you do not have locally.",
        question: "What is the clean, non-destructive way to resolve this rejection?",
        options: [
          "Run `git pull --rebase origin main` (or `git pull`) to integrate remote commits, then `git push`",
          "Run `git push --force origin main` immediately",
          "Remove `origin` and re-add it",
          "Run `git reset --hard HEAD~1`",
        ],
        answer: 0,
        basePoints: 160,
        hints: [
          "Force-pushing over `main` would erase your teammate's merged PR.",
          "Integrate the remote commits locally before pushing again.",
        ],
        explanation:
          "Pulling first brings down your teammate's commits so your subsequent push advances `origin/main` cleanly without losing anyone's work.",
      },
      {
        id: "mp3-case3",
        category: "Undoing Commits Safely",
        title: "Broken Commit Pushed to Shared Main",
        situation:
          "Commit `e4f8a12` introduced a crash on `main` yesterday, and five teammates have already pulled it.",
        terminalOutput:
          "$ git log --oneline -n 2\ne4f8a12 Break auth middleware (origin/main)\n9c1d0b3 Add dashboard metrics",
        question: "Which command undoes `e4f8a12` safely without rewriting shared history?",
        options: [
          "git revert e4f8a12",
          "git reset --hard 9c1d0b3 && git push --force",
          "git rebase -i 9c1d0b3",
          "git clean -fdx",
        ],
        answer: 0,
        basePoints: 160,
        hints: [
          "Never rewrite commits that teammates already based work upon.",
          "Create a new forward commit that reverses the faulty commit.",
        ],
        explanation:
          "`git revert e4f8a12` appends a new commit with the inverse diff, keeping shared branch history intact.",
      },
      {
        id: "mp3-case4",
        category: "Merge Conflicts",
        title: "Wrong Branch Merged Mid-Conflict",
        situation:
          "You accidentally started `git merge experimental` into `main`, triggering 12 conflicted files. You have NOT committed the merge yet.",
        terminalOutput:
          "$ git status\nYou have unmerged paths.\n  (fix conflicts and run \"git commit\")\n  (use \"git merge --abort\" to abort the merge)",
        question: "How do you cleanly cancel the merge and return `main` to its exact pre-merge state?",
        options: [
          "git merge --abort",
          "git revert HEAD",
          "git branch -D main",
          "git push --delete origin experimental",
        ],
        answer: 0,
        basePoints: 160,
        hints: [
          "Look closely at the hint printed inside `git status`.",
          "You want to abort the in-progress merge before any merge commit is recorded.",
        ],
        explanation:
          "`git merge --abort` reconstructs your pre-merge working tree and clears the in-progress merge state.",
      },
    ],
  },
};
