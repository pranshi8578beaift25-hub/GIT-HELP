// Structured multi-round pairs for Game 2: Git Word Match.
// Level 1: Beginner | Level 2: Intermediate | Level 3: Advanced.

export const WORD_MATCH_LEVELS = {
  "level-1": {
    roundTimeSec: 90, // Gentle beginner pace per round
    rounds: [
      {
        id: "wm1-r1",
        title: "Round 1: Starting & Snapshotting",
        pairs: [
          {
            id: "wm1-p1",
            command: "git init",
            meaning: "Initialize a new repository",
            explanation: "`git init` creates a hidden `.git` folder to begin version tracking.",
          },
          {
            id: "wm1-p2",
            command: "git clone",
            meaning: "Copy a remote repository",
            explanation: "`git clone <url>` downloads a repository, its commit history, and sets `origin`.",
          },
          {
            id: "wm1-p3",
            command: "git add",
            meaning: "Stage changes for the next commit",
            explanation: "`git add` moves modified and new files into the staging area (index).",
          },
          {
            id: "wm1-p4",
            command: "git commit",
            meaning: "Save staged changes in a commit",
            explanation: "`git commit` records a permanent snapshot of what is currently staged.",
          },
        ],
      },
      {
        id: "wm1-r2",
        title: "Round 2: Checking & Inspecting",
        pairs: [
          {
            id: "wm1-p5",
            command: "git status",
            meaning: "Check the working tree status",
            explanation: "`git status` lists staged, modified, and untracked files.",
          },
          {
            id: "wm1-p6",
            command: "git log",
            meaning: "Inspect commit history",
            explanation: "`git log` displays past commits in reverse chronological order.",
          },
          {
            id: "wm1-p7",
            command: "git diff",
            meaning: "View unstaged line-by-line changes",
            explanation: "`git diff` compares your working directory against the staging area.",
          },
          {
            id: "wm1-p8",
            command: "git rm",
            meaning: "Delete a tracked file and stage removal",
            explanation: "`git rm <file>` removes the file and queues its deletion for the next commit.",
          },
        ],
      },
    ],
  },

  "level-2": {
    roundTimeSec: 75,
    rounds: [
      {
        id: "wm2-r1",
        title: "Round 1: Branching & Combining",
        pairs: [
          {
            id: "wm2-p1",
            command: "git branch",
            meaning: "List or manage branches",
            explanation: "`git branch` lists local branches and highlights the active branch.",
          },
          {
            id: "wm2-p2",
            command: "git switch -c",
            meaning: "Create and switch to a new branch",
            explanation: "`git switch -c <name>` creates a branch and checks it out immediately.",
          },
          {
            id: "wm2-p3",
            command: "git merge",
            meaning: "Combine branch histories",
            explanation: "`git merge <branch>` integrates another branch's commits into your current branch.",
          },
          {
            id: "wm2-p4",
            command: "git branch -d",
            meaning: "Safely delete a merged branch",
            explanation: "Lowercase `-d` prevents accidentally deleting unmerged work.",
          },
        ],
      },
      {
        id: "wm2-r2",
        title: "Round 2: Remotes & Team Sync",
        pairs: [
          {
            id: "wm2-p5",
            command: "git push",
            meaning: "Upload local commits",
            explanation: "`git push` sends your committed local branch updates to a remote repo.",
          },
          {
            id: "wm2-p6",
            command: "git pull",
            meaning: "Fetch and integrate remote changes",
            explanation: "`git pull` runs `git fetch` followed by merging (or rebasing) into your current branch.",
          },
          {
            id: "wm2-p7",
            command: "git fetch",
            meaning: "Download remote changes without integrating",
            explanation: "`git fetch` updates remote-tracking refs without altering your working files.",
          },
          {
            id: "wm2-p8",
            command: "git remote -v",
            meaning: "Show configured remote repository URLs",
            explanation: "`git remote -v` prints fetch and push URLs for aliases such as `origin`.",
          },
        ],
      },
    ],
  },

  "level-3": {
    roundTimeSec: 65,
    rounds: [
      {
        id: "wm3-r1",
        title: "Round 1: Surgical Undo & Stashing",
        pairs: [
          {
            id: "wm3-p1",
            command: "git restore --staged",
            meaning: "Unstage a file while keeping local edits",
            explanation: "`git restore --staged <file>` removes a file from the index without losing edits.",
          },
          {
            id: "wm3-p2",
            command: "git reset --soft HEAD~1",
            meaning: "Undo last commit and keep changes staged",
            explanation: "`--soft` moves `HEAD` back one commit while preserving staged changes.",
          },
          {
            id: "wm3-p3",
            command: "git revert",
            meaning: "Create a new commit that reverses an older one",
            explanation: "`git revert` undoes pushed commits safely without rewriting shared history.",
          },
          {
            id: "wm3-p4",
            command: "git stash pop",
            meaning: "Restore shelved edits and drop stash entry",
            explanation: "`git stash pop` reapplies the top stash and removes it from `git stash list`.",
          },
        ],
      },
      {
        id: "wm3-r2",
        title: "Round 2: Troubleshooting & Forensics",
        pairs: [
          {
            id: "wm3-p5",
            command: "git reflog",
            meaning: "View local HEAD movement log to rescue commits",
            explanation: "`git reflog` helps locate commits lost after an accidental `reset --hard`.",
          },
          {
            id: "wm3-p6",
            command: "git cherry-pick",
            meaning: "Apply a single commit from another branch",
            explanation: "`git cherry-pick <hash>` copies one chosen commit onto your active branch.",
          },
          {
            id: "wm3-p7",
            command: "git merge --abort",
            meaning: "Cancel a conflicted merge back to pre-merge state",
            explanation: "`git merge --abort` restores your branch safely if a merge conflict goes sideways.",
          },
          {
            id: "wm3-p8",
            command: "git push --force-with-lease",
            meaning: "Force-push safely only if remote didn't advance",
            explanation: "`--force-with-lease` protects teammates' newer commits from accidental overwrite.",
          },
        ],
      },
    ],
  },
};
