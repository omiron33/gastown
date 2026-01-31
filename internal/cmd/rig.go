// Package cmd provides CLI commands for the gt tool.
package cmd

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/spf13/cobra"
	"github.com/steveyegge/gastown/internal/beads"
	"github.com/steveyegge/gastown/internal/config"
	"github.com/steveyegge/gastown/internal/crew"
	"github.com/steveyegge/gastown/internal/deps"
	"github.com/steveyegge/gastown/internal/git"
	"github.com/steveyegge/gastown/internal/polecat"
	"github.com/steveyegge/gastown/internal/refinery"
	"github.com/steveyegge/gastown/internal/rig"
	"github.com/steveyegge/gastown/internal/style"
	"github.com/steveyegge/gastown/internal/tmux"
	"github.com/steveyegge/gastown/internal/wisp"
	"github.com/steveyegge/gastown/internal/witness"
	"github.com/steveyegge/gastown/internal/workspace"
)

var rigCmd = &cobra.Command{
	Use:     "rig",
	GroupID: GroupWorkspace,
	Short:   "Manage rigs in the workspace",
	RunE:    requireSubcommand,
	Long: `Manage rigs (project containers) in the Gas Town workspace.

A rig is a container for managing a project and its agents:
  - refinery/rig/  Canonical main clone (Refinery's working copy)
  - mayor/rig/     Mayor's working clone for this rig
  - crew/<name>/   Human workspace(s)
  - witness/       Witness agent (no clone)
  - polecats/      Worker directories
  - .beads/        Rig-level issue tracking`,
}

var rigAddCmd = &cobra.Command{
	Use:   "add <name> <git-url>",
	Short: "Add a new rig to the workspace",
	Long: `Add a new rig by cloning a repository.

This creates a rig container with:
  - config.json           Rig configuration
  - .beads/               Rig-level issue tracking (initialized)
  - plugins/              Rig-level plugin directory
  - refinery/rig/         Canonical main clone
  - mayor/rig/            Mayor's working clone
  - crew/                 Empty crew directory (add members with 'gt crew add')
  - witness/              Witness agent directory
  - polecats/             Worker directory (empty)

The command also:
  - Seeds patrol molecules (Deacon, Witness, Refinery)
  - Creates ~/gt/plugins/ (town-level) if it doesn't exist
  - Creates <rig>/plugins/ (rig-level)

Example:
  gt rig add gastown https://github.com/steveyegge/gastown
  gt rig add my-project git@github.com:user/repo.git --prefix mp`,
	Args: cobra.ExactArgs(2),
	RunE: runRigAdd,
}

var rigListCmd = &cobra.Command{
	Use:   "list",
	Short: "List all rigs in the workspace",
	RunE:  runRigList,
}

var rigRemoveCmd = &cobra.Command{
	Use:   "remove <name>",
	Short: "Remove a rig from the registry (does not delete files)",
	Args:  cobra.ExactArgs(1),
	RunE:  runRigRemove,
}

var rigResetCmd = &cobra.Command{
	Use:   "reset",
	Short: "Reset rig state (handoff content, mail, stale issues)",
	Long: `Reset various rig state.

By default, resets all resettable state. Use flags to reset specific items.

Examples:
  gt rig reset              # Reset all state
  gt rig reset --handoff    # Clear handoff content only
  gt rig reset --mail       # Clear stale mail messages only
  gt rig reset --stale      # Reset orphaned in_progress issues
  gt rig reset --stale --dry-run  # Preview what would be reset`,
	RunE: runRigReset,
}

var rigBootCmd = &cobra.Command{
	Use:   "boot <rig>",
	Short: "Start witness and refinery for a rig",
	Long: `Start the witness and refinery agents for a rig.

This is the inverse of 'gt rig shutdown'. It starts:
- The witness (if not already running)
- The refinery (if not already running)

Polecats are NOT started by this command - they are spawned
on demand when work is assigned.

Examples:
  gt rig boot greenplace`,
	Args: cobra.ExactArgs(1),
	RunE: runRigBoot,
}

var rigStartCmd = &cobra.Command{
	Use:   "start <rig>...",
	Short: "Start witness and refinery on patrol for one or more rigs",
	Long: `Start the witness and refinery agents on patrol for one or more rigs.

This is similar to 'gt rig boot' but supports multiple rigs at once.
For each rig, it starts:
- The witness (if not already running)
- The refinery (if not already running)

Polecats are NOT started by this command - they are spawned
on demand when work is assigned.

Examples:
  gt rig start gastown
  gt rig start gastown beads
  gt rig start gastown beads myproject`,
	Args: cobra.MinimumNArgs(1),
	RunE: runRigStart,
}

var rigRebootCmd = &cobra.Command{
	Use:   "reboot <rig>",
	Short: "Restart witness and refinery for a rig",
	Long: `Restart the patrol agents (witness and refinery) for a rig.

This is equivalent to 'gt rig shutdown' followed by 'gt rig boot'.
Useful after polecats complete work and land their changes.

Examples:
  gt rig reboot greenplace
  gt rig reboot beads --force`,
	Args: cobra.ExactArgs(1),
	RunE: runRigReboot,
}

var rigShutdownCmd = &cobra.Command{
	Use:   "shutdown <rig>",
	Short: "Gracefully stop all rig agents",
	Long: `Stop all agents in a rig.

This command gracefully shuts down:
- All polecat sessions
- The refinery (if running)
- The witness (if running)

Before shutdown, checks all polecats for uncommitted work:
- Uncommitted changes (modified/untracked files)
- Stashes
- Unpushed commits

Use --force to skip graceful shutdown and kill immediately.
Use --nuclear to bypass ALL safety checks (will lose work!).

Examples:
  gt rig shutdown greenplace
  gt rig shutdown greenplace --force
  gt rig shutdown greenplace --nuclear  # DANGER: loses uncommitted work`,
	Args: cobra.ExactArgs(1),
	RunE: runRigShutdown,
}

var rigStatusCmd = &cobra.Command{
	Use:   "status [rig]",
	Short: "Show detailed status for a specific rig",
	Long: `Show detailed status for a specific rig including all workers.

If no rig is specified, infers the rig from the current directory.

Displays:
- Rig information (name, path, beads prefix)
- Witness status (running/stopped, uptime)
- Refinery status (running/stopped, uptime, queue size)
- Polecats (name, state, assigned issue, session status)
- Crew members (name, branch, session status, git status)

Examples:
  gt rig status           # Infer rig from current directory
  gt rig status gastown
  gt rig status beads`,
	Args: cobra.MaximumNArgs(1),
	RunE: runRigStatus,
}

var rigStopCmd = &cobra.Command{
	Use:   "stop <rig>...",
	Short: "Stop one or more rigs (shutdown semantics)",
	Long: `Stop all agents in one or more rigs.

This command is similar to 'gt rig shutdown' but supports multiple rigs.
For each rig, it gracefully shuts down:
- All polecat sessions
- The refinery (if running)
- The witness (if running)

Before shutdown, checks all polecats for uncommitted work:
- Uncommitted changes (modified/untracked files)
- Stashes
- Unpushed commits

Use --force to skip graceful shutdown and kill immediately.
Use --nuclear to bypass ALL safety checks (will lose work!).

Examples:
  gt rig stop gastown
  gt rig stop gastown beads
  gt rig stop --force gastown beads
  gt rig stop --nuclear gastown  # DANGER: loses uncommitted work`,
	Args: cobra.MinimumNArgs(1),
	RunE: runRigStop,
}

var rigRestartCmd = &cobra.Command{
	Use:   "restart <rig>...",
	Short: "Restart one or more rigs (stop then start)",
	Long: `Restart the patrol agents (witness and refinery) for one or more rigs.

This is equivalent to 'gt rig stop' followed by 'gt rig start' for each rig.
Useful after polecats complete work and land their changes.

Before shutdown, checks all polecats for uncommitted work:
- Uncommitted changes (modified/untracked files)
- Stashes
- Unpushed commits

Use --force to skip graceful shutdown and kill immediately.
Use --nuclear to bypass ALL safety checks (will lose work!).

Examples:
  gt rig restart gastown
  gt rig restart gastown beads
  gt rig restart --force gastown beads
  gt rig restart --nuclear gastown  # DANGER: loses uncommitted work`,
	Args: cobra.MinimumNArgs(1),
	RunE: runRigRestart,
}

var rigCreateCmd = &cobra.Command{
	Use:   "create <name> <path>",
	Short: "Create a new rig from a local directory",
	Long: `Create a new rig from an existing local git repository.

Unlike 'rig add' which clones from a remote URL, 'create' initializes
a rig from a local path. The path must be an existing git repository.

This creates a lightweight rig structure that links to your existing repo:
  - .beads/             Rig-level issue tracking (initialized)
  - crew/               Crew directory with symlink to your repo
  - formulas/           Formula directory (unless --minimal)
  - plans/              Plans directory (unless --minimal)
  - .claude/            Claude settings (with --with-claude)

Example:
  gt rig create my-project /path/to/repo --prefix mp
  gt rig create my-project . --prefix mp --minimal
  gt rig create my-project /path/to/repo --prefix mp --with-claude`,
	Args: cobra.ExactArgs(2),
	RunE: runRigCreate,
}

var rigValidateCmd = &cobra.Command{
	Use:   "validate [name]",
	Short: "Validate rig structure and configuration",
	Long: `Check an existing rig for structural issues and configuration problems.

Validates:
  - Required directories exist (.beads/, crew/)
  - Configuration files are valid (config.yaml, .beads/config.yaml)
  - Prefix matches registry
  - Optional directories if full setup was used

If no rig name is specified, infers the rig from the current directory.

Examples:
  gt rig validate              # Validate rig from current directory
  gt rig validate my-project   # Validate specific rig`,
	Args: cobra.MaximumNArgs(1),
	RunE: runRigValidate,
}

var rigRepairCmd = &cobra.Command{
	Use:   "repair [name]",
	Short: "Repair common rig structure issues",
	Long: `Attempt to fix common rig structure issues.

Repairs:
  - Missing required directories (.beads/, crew/)
  - Missing or invalid configuration files
  - Permission issues (where possible)

If no rig name is specified, infers the rig from the current directory.

Examples:
  gt rig repair                    # Repair rig from current directory
  gt rig repair my-project         # Repair specific rig
  gt rig repair my-project --dry-run  # Preview what would be repaired
  gt rig repair my-project --force    # Repair without prompting`,
	Args: cobra.MaximumNArgs(1),
	RunE: runRigRepair,
}

// Flags
var (
	rigAddPrefix       string
	rigAddLocalRepo    string
	rigAddBranch       string
	rigResetHandoff    bool
	rigResetMail       bool
	rigResetStale      bool
	rigResetDryRun     bool
	rigResetRole       string
	rigShutdownForce   bool
	rigShutdownNuclear bool
	rigStopForce       bool
	rigStopNuclear     bool
	rigRestartForce    bool
	rigRestartNuclear  bool

	// rig create flags
	rigCreatePrefix     string
	rigCreateMinimal    bool
	rigCreateWithClaude bool
	rigCreateDryRun     bool

	// rig repair flags
	rigRepairDryRun bool
	rigRepairForce  bool
)

func init() {
	rootCmd.AddCommand(rigCmd)
	rigCmd.AddCommand(rigAddCmd)
	rigCmd.AddCommand(rigBootCmd)
	rigCmd.AddCommand(rigCreateCmd)
	rigCmd.AddCommand(rigListCmd)
	rigCmd.AddCommand(rigRebootCmd)
	rigCmd.AddCommand(rigRemoveCmd)
	rigCmd.AddCommand(rigRepairCmd)
	rigCmd.AddCommand(rigResetCmd)
	rigCmd.AddCommand(rigRestartCmd)
	rigCmd.AddCommand(rigShutdownCmd)
	rigCmd.AddCommand(rigStartCmd)
	rigCmd.AddCommand(rigStatusCmd)
	rigCmd.AddCommand(rigStopCmd)
	rigCmd.AddCommand(rigValidateCmd)

	rigAddCmd.Flags().StringVar(&rigAddPrefix, "prefix", "", "Beads issue prefix (default: derived from name)")
	rigAddCmd.Flags().StringVar(&rigAddLocalRepo, "local-repo", "", "Local repo path to share git objects (optional)")
	rigAddCmd.Flags().StringVar(&rigAddBranch, "branch", "", "Default branch name (default: auto-detected from remote)")

	rigCreateCmd.Flags().StringVar(&rigCreatePrefix, "prefix", "", "Beads issue prefix (2-3 chars, required)")
	rigCreateCmd.Flags().BoolVar(&rigCreateMinimal, "minimal", false, "Skip creating formulas/ and plans/ directories")
	rigCreateCmd.Flags().BoolVar(&rigCreateWithClaude, "with-claude", false, "Create .claude/commands/, .claude/skills/, CLAUDE.md, and AGENTS.md")
	rigCreateCmd.Flags().BoolVar(&rigCreateDryRun, "dry-run", false, "Show what would be created without making changes")
	_ = rigCreateCmd.MarkFlagRequired("prefix")

	rigRepairCmd.Flags().BoolVar(&rigRepairDryRun, "dry-run", false, "Show what would be repaired without making changes")
	rigRepairCmd.Flags().BoolVar(&rigRepairForce, "force", false, "Repair without prompting for confirmation")

	rigResetCmd.Flags().BoolVar(&rigResetHandoff, "handoff", false, "Clear handoff content")
	rigResetCmd.Flags().BoolVar(&rigResetMail, "mail", false, "Clear stale mail messages")
	rigResetCmd.Flags().BoolVar(&rigResetStale, "stale", false, "Reset orphaned in_progress issues (no active session)")
	rigResetCmd.Flags().BoolVar(&rigResetDryRun, "dry-run", false, "Show what would be reset without making changes")
	rigResetCmd.Flags().StringVar(&rigResetRole, "role", "", "Role to reset (default: auto-detect from cwd)")

	rigShutdownCmd.Flags().BoolVarP(&rigShutdownForce, "force", "f", false, "Force immediate shutdown")
	rigShutdownCmd.Flags().BoolVar(&rigShutdownNuclear, "nuclear", false, "DANGER: Bypass ALL safety checks (loses uncommitted work!)")

	rigRebootCmd.Flags().BoolVarP(&rigShutdownForce, "force", "f", false, "Force immediate shutdown during reboot")

	rigStopCmd.Flags().BoolVarP(&rigStopForce, "force", "f", false, "Force immediate shutdown")
	rigStopCmd.Flags().BoolVar(&rigStopNuclear, "nuclear", false, "DANGER: Bypass ALL safety checks (loses uncommitted work!)")

	rigRestartCmd.Flags().BoolVarP(&rigRestartForce, "force", "f", false, "Force immediate shutdown during restart")
	rigRestartCmd.Flags().BoolVar(&rigRestartNuclear, "nuclear", false, "DANGER: Bypass ALL safety checks (loses uncommitted work!)")
}

func runRigAdd(cmd *cobra.Command, args []string) error {
	name := args[0]
	gitURL := args[1]

	// Ensure beads (bd) is available before proceeding
	if err := deps.EnsureBeads(true); err != nil {
		return fmt.Errorf("beads dependency check failed: %w", err)
	}

	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		// Create new if doesn't exist
		rigsConfig = &config.RigsConfig{
			Version: 1,
			Rigs:    make(map[string]config.RigEntry),
		}
	}

	// Create rig manager
	g := git.NewGit(townRoot)
	mgr := rig.NewManager(townRoot, rigsConfig, g)

	fmt.Printf("Creating rig %s...\n", style.Bold.Render(name))
	fmt.Printf("  Repository: %s\n", gitURL)
	if rigAddLocalRepo != "" {
		fmt.Printf("  Local repo: %s\n", rigAddLocalRepo)
	}

	startTime := time.Now()

	// Add the rig
	newRig, err := mgr.AddRig(rig.AddRigOptions{
		Name:          name,
		GitURL:        gitURL,
		BeadsPrefix:   rigAddPrefix,
		LocalRepo:     rigAddLocalRepo,
		DefaultBranch: rigAddBranch,
	})
	if err != nil {
		return fmt.Errorf("adding rig: %w", err)
	}

	// Save updated rigs config
	if err := config.SaveRigsConfig(rigsPath, rigsConfig); err != nil {
		return fmt.Errorf("saving rigs config: %w", err)
	}

	// Add route to town-level routes.jsonl for prefix-based routing.
	// Route points to the canonical beads location:
	// - If source repo has .beads/ tracked in git, route to mayor/rig
	// - Otherwise route to rig root (where initBeads creates the database)
	// The conditional routing is necessary because initBeads creates the database at
	// "<rig>/.beads", while repos with tracked beads have their database at mayor/rig/.beads.
	var beadsWorkDir string
	if newRig.Config.Prefix != "" {
		routePath := name
		mayorRigBeads := filepath.Join(townRoot, name, "mayor", "rig", ".beads")
		if _, err := os.Stat(mayorRigBeads); err == nil {
			// Source repo has .beads/ tracked - route to mayor/rig
			routePath = name + "/mayor/rig"
			beadsWorkDir = filepath.Join(townRoot, name, "mayor", "rig")
		} else {
			beadsWorkDir = filepath.Join(townRoot, name)
		}
		route := beads.Route{
			Prefix: newRig.Config.Prefix + "-",
			Path:   routePath,
		}
		if err := beads.AppendRoute(townRoot, route); err != nil {
			// Non-fatal: routing will still work, just not from town root
			fmt.Printf("  %s Could not update routes.jsonl: %v\n", style.Warning.Render("!"), err)
		}
	}

	// Create rig identity bead
	if newRig.Config.Prefix != "" && beadsWorkDir != "" {
		bd := beads.New(beadsWorkDir)
		rigBeadID := beads.RigBeadIDWithPrefix(newRig.Config.Prefix, name)
		fields := &beads.RigFields{
			Repo:   gitURL,
			Prefix: newRig.Config.Prefix,
			State:  "active",
		}
		if _, err := bd.CreateRigBead(rigBeadID, name, fields); err != nil {
			// Non-fatal: rig is functional without the identity bead
			fmt.Printf("  %s Could not create rig identity bead: %v\n", style.Warning.Render("!"), err)
		} else {
			fmt.Printf("  Created rig identity bead: %s\n", rigBeadID)
		}
	}

	elapsed := time.Since(startTime)

	// Read default branch from rig config
	defaultBranch := "main"
	if rigCfg, err := rig.LoadRigConfig(filepath.Join(townRoot, name)); err == nil && rigCfg.DefaultBranch != "" {
		defaultBranch = rigCfg.DefaultBranch
	}

	fmt.Printf("\n%s Rig created in %.1fs\n", style.Success.Render("✓"), elapsed.Seconds())
	fmt.Printf("\nStructure:\n")
	fmt.Printf("  %s/\n", name)
	fmt.Printf("  ├── config.json\n")
	fmt.Printf("  ├── .repo.git/        (shared bare repo for refinery+polecats)\n")
	fmt.Printf("  ├── .beads/           (prefix: %s)\n", newRig.Config.Prefix)
	fmt.Printf("  ├── plugins/          (rig-level plugins)\n")
	fmt.Printf("  ├── mayor/rig/        (clone: %s)\n", defaultBranch)
	fmt.Printf("  ├── refinery/rig/     (worktree: %s, sees polecat branches)\n", defaultBranch)
	fmt.Printf("  ├── crew/             (empty - add crew with 'gt crew add')\n")
	fmt.Printf("  ├── witness/\n")
	fmt.Printf("  └── polecats/\n")

	fmt.Printf("\nNext steps:\n")
	fmt.Printf("  gt crew add <name> --rig %s   # Create your personal workspace\n", name)
	fmt.Printf("  cd %s/crew/<name>              # Start working\n", filepath.Join(townRoot, name))

	return nil
}

func runRigCreate(cmd *cobra.Command, args []string) error {
	name := args[0]
	repoPath := args[1]

	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Resolve the repo path to absolute
	absRepoPath, err := filepath.Abs(repoPath)
	if err != nil {
		return fmt.Errorf("resolving path: %w", err)
	}

	// Validate the path exists
	info, err := os.Stat(absRepoPath)
	if err != nil {
		if os.IsNotExist(err) {
			return fmt.Errorf("path does not exist: %s", absRepoPath)
		}
		return fmt.Errorf("checking path: %w", err)
	}
	if !info.IsDir() {
		return fmt.Errorf("path is not a directory: %s", absRepoPath)
	}

	// Validate it's a git repository
	repoGit := git.NewGit(absRepoPath)
	if !repoGit.IsRepo() {
		return fmt.Errorf("path is not a git repository: %s", absRepoPath)
	}

	// Validate rig name: reject characters that break agent ID parsing
	if strings.ContainsAny(name, "-. ") {
		sanitized := strings.NewReplacer("-", "_", ".", "_", " ", "_").Replace(name)
		sanitized = strings.ToLower(sanitized)
		return fmt.Errorf("rig name %q contains invalid characters; hyphens, dots, and spaces are reserved for agent ID parsing. Try %q instead", name, sanitized)
	}

	// Validate prefix (2-3 chars, alphanumeric)
	prefix := rigCreatePrefix
	if len(prefix) < 2 || len(prefix) > 3 {
		return fmt.Errorf("prefix must be 2-3 characters, got %d: %q", len(prefix), prefix)
	}
	for _, c := range prefix {
		if !((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9')) {
			return fmt.Errorf("prefix must be alphanumeric: %q", prefix)
		}
	}
	prefix = strings.ToLower(prefix)

	// Load rigs config to check for existing rigs
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		// Create new if doesn't exist
		rigsConfig = &config.RigsConfig{
			Version: 1,
			Rigs:    make(map[string]config.RigEntry),
		}
	}

	// Check for name clash
	if _, exists := rigsConfig.Rigs[name]; exists {
		return fmt.Errorf("rig %q already exists", name)
	}

	// Check for prefix clash
	for rigName, entry := range rigsConfig.Rigs {
		if entry.BeadsConfig != nil && entry.BeadsConfig.Prefix == prefix {
			return fmt.Errorf("prefix %q already used by rig %q", prefix, rigName)
		}
	}

	// Check if rig directory already exists
	rigPath := filepath.Join(townRoot, name)
	if _, err := os.Stat(rigPath); err == nil {
		return fmt.Errorf("directory already exists: %s", rigPath)
	}

	// Get git remote URL if available
	gitURL, _ := repoGit.RemoteURL("origin")

	// Dry run output
	if rigCreateDryRun {
		fmt.Printf("%s Dry run - would create:\n\n", style.Dim.Render("[dry-run]"))
		fmt.Printf("  %s/\n", name)
		fmt.Printf("  ├── config.yaml       (rig metadata)\n")
		fmt.Printf("  ├── metadata.json     (rig identity)\n")
		fmt.Printf("  ├── .beads/           (prefix: %s)\n", prefix)
		fmt.Printf("  ├── crew/             (symlink to %s)\n", absRepoPath)
		if !rigCreateMinimal {
			fmt.Printf("  ├── formulas/\n")
			fmt.Printf("  └── plans/\n")
		}
		if rigCreateWithClaude {
			fmt.Printf("  ├── .claude/commands/\n")
			fmt.Printf("  ├── .claude/skills/\n")
			fmt.Printf("  ├── CLAUDE.md\n")
			fmt.Printf("  └── AGENTS.md\n")
		}
		fmt.Printf("\nTown-level updates:\n")
		fmt.Printf("  .beads-wisp/config/%s.json  (wisp config)\n", name)
		fmt.Printf("  %s                       (registry)\n", rigsPath)
		if gitURL != "" {
			fmt.Printf("  git_url: %s\n", gitURL)
		}
		fmt.Printf("  prefix: %s\n", prefix)
		return nil
	}

	fmt.Printf("Creating rig %s from %s...\n", style.Bold.Render(name), absRepoPath)
	startTime := time.Now()

	// Create rig directory
	if err := os.MkdirAll(rigPath, 0755); err != nil {
		return fmt.Errorf("creating rig directory: %w", err)
	}

	// Track cleanup on failure
	cleanup := func() { _ = os.RemoveAll(rigPath) }
	success := false
	defer func() {
		if !success {
			cleanup()
		}
	}()

	// Create config.yaml
	configContent := fmt.Sprintf(`# Rig Configuration
name: %s
prefix: %s
local_repo: %s
`, name, prefix, absRepoPath)
	if gitURL != "" {
		configContent += fmt.Sprintf("git_url: %s\n", gitURL)
	}
	configPath := filepath.Join(rigPath, "config.yaml")
	if err := os.WriteFile(configPath, []byte(configContent), 0644); err != nil {
		return fmt.Errorf("writing config.yaml: %w", err)
	}
	fmt.Printf("  Created config.yaml\n")

	// Create metadata.json
	metadataContent := fmt.Sprintf(`{
  "type": "rig",
  "version": 1,
  "name": %q,
  "local_repo": %q,
  "git_url": %q,
  "created_at": %q,
  "beads": {
    "prefix": %q
  }
}
`, name, absRepoPath, gitURL, time.Now().Format(time.RFC3339), prefix)
	metadataPath := filepath.Join(rigPath, "metadata.json")
	if err := os.WriteFile(metadataPath, []byte(metadataContent), 0644); err != nil {
		return fmt.Errorf("writing metadata.json: %w", err)
	}
	fmt.Printf("  Created metadata.json\n")

	// Create .beads/ directory and initialize
	beadsDir := filepath.Join(rigPath, ".beads")
	if err := os.MkdirAll(beadsDir, 0755); err != nil {
		return fmt.Errorf("creating .beads directory: %w", err)
	}

	// Create beads config.yaml
	beadsConfigContent := fmt.Sprintf("prefix: %s\n", prefix)
	beadsConfigPath := filepath.Join(beadsDir, "config.yaml")
	if err := os.WriteFile(beadsConfigPath, []byte(beadsConfigContent), 0644); err != nil {
		return fmt.Errorf("writing beads config.yaml: %w", err)
	}

	// Create empty issues.jsonl
	issuesJSONL := filepath.Join(beadsDir, "issues.jsonl")
	if err := os.WriteFile(issuesJSONL, []byte{}, 0644); err != nil {
		return fmt.Errorf("creating issues.jsonl: %w", err)
	}
	fmt.Printf("  Initialized .beads/ (prefix: %s)\n", prefix)

	// Create wisp config at town level (.beads-wisp/config/<rigname>.json)
	wispConfigDir := filepath.Join(townRoot, ".beads-wisp", "config")
	if err := os.MkdirAll(wispConfigDir, 0755); err != nil {
		return fmt.Errorf("creating wisp config directory: %w", err)
	}
	wispConfigPath := filepath.Join(wispConfigDir, name+".json")
	wispConfigContent := fmt.Sprintf(`{"rig":%q,"values":{},"blocked":[]}`, name)
	if err := os.WriteFile(wispConfigPath, []byte(wispConfigContent+"\n"), 0644); err != nil {
		return fmt.Errorf("creating wisp config: %w", err)
	}
	fmt.Printf("  Created wisp config: .beads-wisp/config/%s.json\n", name)

	// Create crew/ directory with symlink to repo
	crewDir := filepath.Join(rigPath, "crew")
	if err := os.MkdirAll(crewDir, 0755); err != nil {
		return fmt.Errorf("creating crew directory: %w", err)
	}

	// Create symlink: crew/main -> absRepoPath
	symlinkPath := filepath.Join(crewDir, "main")
	if err := os.Symlink(absRepoPath, symlinkPath); err != nil {
		return fmt.Errorf("creating symlink to repo: %w", err)
	}
	fmt.Printf("  Created crew/main -> %s\n", absRepoPath)

	// Create optional directories
	if !rigCreateMinimal {
		// Create formulas/
		formulasDir := filepath.Join(rigPath, "formulas")
		if err := os.MkdirAll(formulasDir, 0755); err != nil {
			return fmt.Errorf("creating formulas directory: %w", err)
		}
		fmt.Printf("  Created formulas/\n")

		// Create plans/
		plansDir := filepath.Join(rigPath, "plans")
		if err := os.MkdirAll(plansDir, 0755); err != nil {
			return fmt.Errorf("creating plans directory: %w", err)
		}
		fmt.Printf("  Created plans/\n")
	}

	// Create Claude-related files if requested
	if rigCreateWithClaude {
		// Create .claude/commands/
		claudeCommandsDir := filepath.Join(rigPath, ".claude", "commands")
		if err := os.MkdirAll(claudeCommandsDir, 0755); err != nil {
			return fmt.Errorf("creating .claude/commands: %w", err)
		}
		fmt.Printf("  Created .claude/commands/\n")

		// Create .claude/skills/
		claudeSkillsDir := filepath.Join(rigPath, ".claude", "skills")
		if err := os.MkdirAll(claudeSkillsDir, 0755); err != nil {
			return fmt.Errorf("creating .claude/skills: %w", err)
		}
		fmt.Printf("  Created .claude/skills/\n")

		// Create CLAUDE.md
		claudeMDContent := fmt.Sprintf(`# %s

## Project Context

This rig was created from a local repository at:
%s

## Beads Issue Tracking

Issues use prefix: %s-

To create an issue: bd create --title "Issue title"
To list issues: bd list
`, name, absRepoPath, prefix)
		claudeMDPath := filepath.Join(rigPath, "CLAUDE.md")
		if err := os.WriteFile(claudeMDPath, []byte(claudeMDContent), 0644); err != nil {
			return fmt.Errorf("writing CLAUDE.md: %w", err)
		}
		fmt.Printf("  Created CLAUDE.md\n")

		// Create AGENTS.md
		agentsMDContent := fmt.Sprintf(`# %s Agent Instructions

## Overview

This rig manages the project at %s.

## Issue Tracking

- Prefix: %s-
- Create: bd create --title "Title"
- List: bd list
- Update: bd update <id> --status done
`, name, absRepoPath, prefix)
		agentsMDPath := filepath.Join(rigPath, "AGENTS.md")
		if err := os.WriteFile(agentsMDPath, []byte(agentsMDContent), 0644); err != nil {
			return fmt.Errorf("writing AGENTS.md: %w", err)
		}
		fmt.Printf("  Created AGENTS.md\n")
	}

	// Register in rigs.json
	rigsConfig.Rigs[name] = config.RigEntry{
		GitURL:    gitURL,
		LocalRepo: absRepoPath,
		AddedAt:   time.Now(),
		BeadsConfig: &config.BeadsConfig{
			Prefix: prefix,
		},
	}

	if err := config.SaveRigsConfig(rigsPath, rigsConfig); err != nil {
		return fmt.Errorf("saving rigs config: %w", err)
	}
	fmt.Printf("  Registered in rigs.json\n")

	// Add route to town-level routes.jsonl for prefix-based routing
	route := beads.Route{
		Prefix: prefix + "-",
		Path:   name,
	}
	if err := beads.AppendRoute(townRoot, route); err != nil {
		fmt.Printf("  %s Could not update routes.jsonl: %v\n", style.Warning.Render("!"), err)
	}

	success = true
	elapsed := time.Since(startTime)

	fmt.Printf("\n%s Rig created in %.1fs\n", style.Success.Render("✓"), elapsed.Seconds())
	fmt.Printf("\nStructure:\n")
	fmt.Printf("  %s/\n", name)
	fmt.Printf("  ├── config.yaml\n")
	fmt.Printf("  ├── metadata.json\n")
	fmt.Printf("  ├── .beads/           (prefix: %s)\n", prefix)
	fmt.Printf("  ├── crew/main         -> %s\n", absRepoPath)
	if !rigCreateMinimal {
		fmt.Printf("  ├── formulas/\n")
		fmt.Printf("  └── plans/\n")
	}
	if rigCreateWithClaude {
		fmt.Printf("  ├── .claude/commands/\n")
		fmt.Printf("  ├── .claude/skills/\n")
		fmt.Printf("  ├── CLAUDE.md\n")
		fmt.Printf("  └── AGENTS.md\n")
	}
	fmt.Printf("\nTown-level:\n")
	fmt.Printf("  .beads-wisp/config/%s.json\n", name)

	fmt.Printf("\nNext steps:\n")
	fmt.Printf("  cd %s                 # Go to rig directory\n", rigPath)
	fmt.Printf("  cd %s/crew/main       # Go to your repo\n", rigPath)
	fmt.Printf("  bd create --title \"...\"  # Create your first issue\n")

	return nil
}

func runRigList(cmd *cobra.Command, args []string) error {
	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		fmt.Println("No rigs configured.")
		return nil
	}

	if len(rigsConfig.Rigs) == 0 {
		fmt.Println("No rigs configured.")
		fmt.Printf("\nAdd one with: %s\n", style.Dim.Render("gt rig add <name> <git-url>"))
		return nil
	}

	// Create rig manager to get details
	g := git.NewGit(townRoot)
	mgr := rig.NewManager(townRoot, rigsConfig, g)

	fmt.Printf("Rigs in %s:\n\n", townRoot)

	for name := range rigsConfig.Rigs {
		r, err := mgr.GetRig(name)
		if err != nil {
			fmt.Printf("  %s %s\n", style.Warning.Render("!"), name)
			continue
		}

		// Check rig health
		healthStatus, healthIssues := checkRigHealth(r.Path, r)

		// Format health status with color
		var healthDisplay string
		switch healthStatus {
		case HealthHealthy:
			healthDisplay = style.Success.Render("[HEALTHY]")
		case HealthWarn:
			issueStr := strings.Join(healthIssues, ", ")
			healthDisplay = style.Warning.Render(fmt.Sprintf("[WARN: %s]", issueStr))
		case HealthError:
			issueStr := strings.Join(healthIssues, ", ")
			healthDisplay = style.Error.Render(fmt.Sprintf("[ERROR: %s]", issueStr))
		}

		summary := r.Summary()
		fmt.Printf("  %s %s\n", style.Bold.Render(name), healthDisplay)
		fmt.Printf("    Polecats: %d  Crew: %d\n", summary.PolecatCount, summary.CrewCount)

		// Collect running agents
		agents := []string{}
		t := tmux.NewTmux()

		// Check witness running status
		witnessSession := fmt.Sprintf("gt-%s-witness", name)
		witnessRunning, _ := t.HasSession(witnessSession)
		if witnessRunning {
			agents = append(agents, "witness")
		}

		// Check refinery running status
		refinerySession := fmt.Sprintf("gt-%s-refinery", name)
		refineryRunning, _ := t.HasSession(refinerySession)
		if refineryRunning {
			agents = append(agents, "refinery")
		}

		if r.HasMayor {
			agents = append(agents, "mayor")
		}

		if len(agents) > 0 {
			fmt.Printf("    Agents: %s\n", strings.Join(agents, ", "))
		} else {
			fmt.Printf("    Agents: %s\n", style.Dim.Render("none"))
		}
		fmt.Println()
	}

	return nil
}

func runRigRemove(cmd *cobra.Command, args []string) error {
	name := args[0]

	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		return fmt.Errorf("loading rigs config: %w", err)
	}

	// Create rig manager
	g := git.NewGit(townRoot)
	mgr := rig.NewManager(townRoot, rigsConfig, g)

	if err := mgr.RemoveRig(name); err != nil {
		return fmt.Errorf("removing rig: %w", err)
	}

	// Save updated config
	if err := config.SaveRigsConfig(rigsPath, rigsConfig); err != nil {
		return fmt.Errorf("saving rigs config: %w", err)
	}

	fmt.Printf("%s Rig %s removed from registry\n", style.Success.Render("✓"), name)
	fmt.Printf("\nNote: Files at %s were NOT deleted.\n", filepath.Join(townRoot, name))
	fmt.Printf("To delete: %s\n", style.Dim.Render(fmt.Sprintf("rm -rf %s", filepath.Join(townRoot, name))))

	return nil
}

func runRigReset(cmd *cobra.Command, args []string) error {
	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	cwd, err := os.Getwd()
	if err != nil {
		return fmt.Errorf("getting current directory: %w", err)
	}

	// Determine role to reset
	roleKey := rigResetRole
	if roleKey == "" {
		// Auto-detect using env-aware role detection
		roleInfo, err := GetRoleWithContext(cwd, townRoot)
		if err != nil {
			return fmt.Errorf("detecting role: %w", err)
		}
		if roleInfo.Role == RoleUnknown {
			return fmt.Errorf("could not detect role; use --role to specify")
		}
		roleKey = string(roleInfo.Role)
	}

	// If no specific flags, reset all; otherwise only reset what's specified
	resetAll := !rigResetHandoff && !rigResetMail && !rigResetStale

	// Town beads for handoff/mail operations
	townBd := beads.New(townRoot)
	// Rig beads for issue operations (uses cwd to find .beads/)
	rigBd := beads.New(cwd)

	// Reset handoff content
	if resetAll || rigResetHandoff {
		if err := townBd.ClearHandoffContent(roleKey); err != nil {
			return fmt.Errorf("clearing handoff content: %w", err)
		}
		fmt.Printf("%s Cleared handoff content for %s\n", style.Success.Render("✓"), roleKey)
	}

	// Clear stale mail messages
	if resetAll || rigResetMail {
		result, err := townBd.ClearMail("Cleared during reset")
		if err != nil {
			return fmt.Errorf("clearing mail: %w", err)
		}
		if result.Closed > 0 || result.Cleared > 0 {
			fmt.Printf("%s Cleared mail: %d closed, %d pinned cleared\n",
				style.Success.Render("✓"), result.Closed, result.Cleared)
		} else {
			fmt.Printf("%s No mail to clear\n", style.Success.Render("✓"))
		}
	}

	// Reset stale in_progress issues
	if resetAll || rigResetStale {
		if err := runResetStale(rigBd, rigResetDryRun); err != nil {
			return fmt.Errorf("resetting stale issues: %w", err)
		}
	}

	return nil
}

// runResetStale resets in_progress issues whose assigned agent no longer has a session.
func runResetStale(bd *beads.Beads, dryRun bool) error {
	t := tmux.NewTmux()

	// Get all in_progress issues
	issues, err := bd.List(beads.ListOptions{
		Status:   "in_progress",
		Priority: -1, // All priorities
	})
	if err != nil {
		return fmt.Errorf("listing in_progress issues: %w", err)
	}

	if len(issues) == 0 {
		fmt.Printf("%s No in_progress issues found\n", style.Success.Render("✓"))
		return nil
	}

	var resetCount, skippedCount int
	var resetIssues []string

	for _, issue := range issues {
		if issue.Assignee == "" {
			continue // No assignee to check
		}

		// Parse assignee: rig/name or rig/crew/name
		sessionName, isPersistent := assigneeToSessionName(issue.Assignee)
		if sessionName == "" {
			continue // Couldn't parse assignee
		}

		// Check if session exists
		hasSession, err := t.HasSession(sessionName)
		if err != nil {
			// tmux error, skip this one
			continue
		}

		if hasSession {
			continue // Session exists, not stale
		}

		// For crew (persistent identities), only reset if explicitly checking sessions
		if isPersistent {
			skippedCount++
			if dryRun {
				fmt.Printf("  %s: %s %s\n",
					style.Dim.Render(issue.ID),
					issue.Assignee,
					style.Dim.Render("(persistent, skipped)"))
			}
			continue
		}

		// Session doesn't exist - this is stale
		if dryRun {
			fmt.Printf("  %s: %s (no session) → open\n",
				style.Bold.Render(issue.ID),
				issue.Assignee)
		} else {
			// Reset status to open and clear assignee
			openStatus := "open"
			emptyAssignee := ""
			if err := bd.Update(issue.ID, beads.UpdateOptions{
				Status:   &openStatus,
				Assignee: &emptyAssignee,
			}); err != nil {
				fmt.Printf("  %s Failed to reset %s: %v\n",
					style.Warning.Render("⚠"),
					issue.ID, err)
				continue
			}
		}
		resetCount++
		resetIssues = append(resetIssues, issue.ID)
	}

	if dryRun {
		if resetCount > 0 || skippedCount > 0 {
			fmt.Printf("\n%s Would reset %d issues, skip %d persistent\n",
				style.Dim.Render("(dry-run)"),
				resetCount, skippedCount)
		} else {
			fmt.Printf("%s No stale issues found\n", style.Success.Render("✓"))
		}
	} else {
		if resetCount > 0 {
			fmt.Printf("%s Reset %d stale issues: %v\n",
				style.Success.Render("✓"),
				resetCount, resetIssues)
		} else {
			fmt.Printf("%s No stale issues to reset\n", style.Success.Render("✓"))
		}
		if skippedCount > 0 {
			fmt.Printf("  Skipped %d persistent (crew) issues\n", skippedCount)
		}
	}

	return nil
}

// assigneeToSessionName converts an assignee (rig/name or rig/crew/name) to tmux session name.
// Returns the session name and whether this is a persistent identity (crew).
func assigneeToSessionName(assignee string) (sessionName string, isPersistent bool) {
	parts := strings.Split(assignee, "/")

	switch len(parts) {
	case 2:
		// rig/polecatName -> gt-rig-polecatName
		return fmt.Sprintf("gt-%s-%s", parts[0], parts[1]), false
	case 3:
		// rig/crew/name -> gt-rig-crew-name
		if parts[1] == "crew" {
			return fmt.Sprintf("gt-%s-crew-%s", parts[0], parts[2]), true
		}
		// Other 3-part formats not recognized
		return "", false
	default:
		return "", false
	}
}

// Helper to check if path exists
func pathExists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

// RigHealthStatus represents the overall health of a rig
type RigHealthStatus string

const (
	HealthHealthy RigHealthStatus = "HEALTHY"
	HealthWarn    RigHealthStatus = "WARN"
	HealthError   RigHealthStatus = "ERROR"
)

// checkRigHealth checks the health of a rig and returns its status and any issues found.
// Health levels:
// - HEALTHY: All required components present and agents running
// - WARN: Optional components missing or agents not running
// - ERROR: Required components missing or config invalid
func checkRigHealth(rigPath string, r *rig.Rig) (status RigHealthStatus, issues []string) {
	status = HealthHealthy

	// Structure health checks
	beadsDir := filepath.Join(rigPath, ".beads")
	beadsConfig := filepath.Join(beadsDir, "config.yaml")
	crewDir := filepath.Join(rigPath, "crew")

	// Check required: .beads/ directory
	if !pathExists(beadsDir) {
		issues = append(issues, "missing .beads/")
		status = HealthError
	} else if !pathExists(beadsConfig) {
		// .beads/ exists but no config.yaml
		issues = append(issues, "missing .beads/config.yaml")
		status = HealthError
	}

	// Check required: crew/ directory
	if !pathExists(crewDir) {
		issues = append(issues, "missing crew/")
		status = HealthError
	}

	// Config health: try to load rig config
	_, err := rig.LoadRigConfig(rigPath)
	if err != nil {
		issues = append(issues, "invalid config")
		if status != HealthError {
			status = HealthError
		}
	}

	// Agent health checks (only warn if not running, not error)
	t := tmux.NewTmux()

	// Check witness
	witnessSession := fmt.Sprintf("gt-%s-witness", r.Name)
	witnessRunning, _ := t.HasSession(witnessSession)
	if !witnessRunning {
		issues = append(issues, "witness not running")
		if status == HealthHealthy {
			status = HealthWarn
		}
	}

	// Check refinery
	refinerySession := fmt.Sprintf("gt-%s-refinery", r.Name)
	refineryRunning, _ := t.HasSession(refinerySession)
	if !refineryRunning {
		issues = append(issues, "refinery not running")
		if status == HealthHealthy {
			status = HealthWarn
		}
	}

	return status, issues
}

func runRigBoot(cmd *cobra.Command, args []string) error {
	rigName := args[0]

	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config and get rig
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		rigsConfig = &config.RigsConfig{Rigs: make(map[string]config.RigEntry)}
	}

	g := git.NewGit(townRoot)
	rigMgr := rig.NewManager(townRoot, rigsConfig, g)
	r, err := rigMgr.GetRig(rigName)
	if err != nil {
		return fmt.Errorf("rig '%s' not found", rigName)
	}

	fmt.Printf("Booting rig %s...\n", style.Bold.Render(rigName))

	var started []string
	var skipped []string

	t := tmux.NewTmux()

	// 1. Start the witness
	// Check actual tmux session, not state file (may be stale)
	witnessSession := fmt.Sprintf("gt-%s-witness", rigName)
	witnessRunning, _ := t.HasSession(witnessSession)
	if witnessRunning {
		skipped = append(skipped, "witness (already running)")
	} else {
		fmt.Printf("  Starting witness...\n")
		witMgr := witness.NewManager(r)
		if err := witMgr.Start(false, "", nil); err != nil {
			if err == witness.ErrAlreadyRunning {
				skipped = append(skipped, "witness (already running)")
			} else {
				return fmt.Errorf("starting witness: %w", err)
			}
		} else {
			started = append(started, "witness")
		}
	}

	// 2. Start the refinery
	// Check actual tmux session, not state file (may be stale)
	refinerySession := fmt.Sprintf("gt-%s-refinery", rigName)
	refineryRunning, _ := t.HasSession(refinerySession)
	if refineryRunning {
		skipped = append(skipped, "refinery (already running)")
	} else {
		fmt.Printf("  Starting refinery...\n")
		refMgr := refinery.NewManager(r)
		if err := refMgr.Start(false, ""); err != nil { // false = background mode
			return fmt.Errorf("starting refinery: %w", err)
		}
		started = append(started, "refinery")
	}

	// Report results
	if len(started) > 0 {
		fmt.Printf("%s Started: %s\n", style.Success.Render("✓"), strings.Join(started, ", "))
	}
	if len(skipped) > 0 {
		fmt.Printf("%s Skipped: %s\n", style.Dim.Render("•"), strings.Join(skipped, ", "))
	}

	return nil
}

func runRigStart(cmd *cobra.Command, args []string) error {
	// Find workspace once
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		rigsConfig = &config.RigsConfig{Rigs: make(map[string]config.RigEntry)}
	}

	g := git.NewGit(townRoot)
	rigMgr := rig.NewManager(townRoot, rigsConfig, g)
	t := tmux.NewTmux()

	var successRigs []string
	var failedRigs []string

	for _, rigName := range args {
		r, err := rigMgr.GetRig(rigName)
		if err != nil {
			fmt.Printf("%s Rig '%s' not found\n", style.Warning.Render("⚠"), rigName)
			failedRigs = append(failedRigs, rigName)
			continue
		}

		// Check if rig is parked or docked
		cfg := wisp.NewConfig(townRoot, rigName)
		status := cfg.GetString("status")
		if status == "parked" || status == "docked" {
			fmt.Printf("%s Rig '%s' is %s - skipping (use 'gt rig unpark' or 'gt rig undock' first)\n",
				style.Warning.Render("⚠"), rigName, status)
			continue
		}

		fmt.Printf("Starting rig %s...\n", style.Bold.Render(rigName))

		var started []string
		var skipped []string
		hasError := false

		// 1. Start the witness
		witnessSession := fmt.Sprintf("gt-%s-witness", rigName)
		witnessRunning, _ := t.HasSession(witnessSession)
		if witnessRunning {
			skipped = append(skipped, "witness")
		} else {
			fmt.Printf("  Starting witness...\n")
			witMgr := witness.NewManager(r)
			if err := witMgr.Start(false, "", nil); err != nil {
				if err == witness.ErrAlreadyRunning {
					skipped = append(skipped, "witness")
				} else {
					fmt.Printf("  %s Failed to start witness: %v\n", style.Warning.Render("⚠"), err)
					hasError = true
				}
			} else {
				started = append(started, "witness")
			}
		}

		// 2. Start the refinery
		refinerySession := fmt.Sprintf("gt-%s-refinery", rigName)
		refineryRunning, _ := t.HasSession(refinerySession)
		if refineryRunning {
			skipped = append(skipped, "refinery")
		} else {
			fmt.Printf("  Starting refinery...\n")
			refMgr := refinery.NewManager(r)
			if err := refMgr.Start(false, ""); err != nil {
				fmt.Printf("  %s Failed to start refinery: %v\n", style.Warning.Render("⚠"), err)
				hasError = true
			} else {
				started = append(started, "refinery")
			}
		}

		// Report results for this rig
		if len(started) > 0 {
			fmt.Printf("  %s Started: %s\n", style.Success.Render("✓"), strings.Join(started, ", "))
		}
		if len(skipped) > 0 {
			fmt.Printf("  %s Skipped: %s (already running)\n", style.Dim.Render("•"), strings.Join(skipped, ", "))
		}

		if hasError {
			failedRigs = append(failedRigs, rigName)
		} else {
			successRigs = append(successRigs, rigName)
		}
		fmt.Println()
	}

	// Summary
	if len(successRigs) > 0 {
		fmt.Printf("%s Started rigs: %s\n", style.Success.Render("✓"), strings.Join(successRigs, ", "))
	}
	if len(failedRigs) > 0 {
		fmt.Printf("%s Failed rigs: %s\n", style.Warning.Render("⚠"), strings.Join(failedRigs, ", "))
		return fmt.Errorf("some rigs failed to start")
	}

	return nil
}

func runRigShutdown(cmd *cobra.Command, args []string) error {
	rigName := args[0]

	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config and get rig
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		rigsConfig = &config.RigsConfig{Rigs: make(map[string]config.RigEntry)}
	}

	g := git.NewGit(townRoot)
	rigMgr := rig.NewManager(townRoot, rigsConfig, g)
	r, err := rigMgr.GetRig(rigName)
	if err != nil {
		return fmt.Errorf("rig '%s' not found", rigName)
	}

	// Check all polecats for uncommitted work (unless nuclear)
	if !rigShutdownNuclear {
		polecatGit := git.NewGit(r.Path)
		polecatMgr := polecat.NewManager(r, polecatGit, nil) // nil tmux: just listing
		polecats, err := polecatMgr.List()
		if err == nil && len(polecats) > 0 {
			var problemPolecats []struct {
				name   string
				status *git.UncommittedWorkStatus
			}

			for _, p := range polecats {
				pGit := git.NewGit(p.ClonePath)
				status, err := pGit.CheckUncommittedWork()
				if err == nil && !status.Clean() {
					problemPolecats = append(problemPolecats, struct {
						name   string
						status *git.UncommittedWorkStatus
					}{p.Name, status})
				}
			}

			if len(problemPolecats) > 0 {
				fmt.Printf("\n%s Cannot shutdown - polecats have uncommitted work:\n\n", style.Warning.Render("⚠"))
				for _, pp := range problemPolecats {
					fmt.Printf("  %s: %s\n", style.Bold.Render(pp.name), pp.status.String())
				}
				fmt.Printf("\nUse %s to force shutdown (DANGER: will lose work!)\n", style.Bold.Render("--nuclear"))
				return fmt.Errorf("refusing to shutdown with uncommitted work")
			}
		}
	}

	fmt.Printf("Shutting down rig %s...\n", style.Bold.Render(rigName))

	var errors []string

	// 1. Stop all polecat sessions
	t := tmux.NewTmux()
	polecatMgr := polecat.NewSessionManager(t, r)
	infos, err := polecatMgr.List()
	if err == nil && len(infos) > 0 {
		fmt.Printf("  Stopping %d polecat session(s)...\n", len(infos))
		if err := polecatMgr.StopAll(rigShutdownForce); err != nil {
			errors = append(errors, fmt.Sprintf("polecat sessions: %v", err))
		}
	}

	// 2. Stop the refinery
	refMgr := refinery.NewManager(r)
	if running, _ := refMgr.IsRunning(); running {
		fmt.Printf("  Stopping refinery...\n")
		if err := refMgr.Stop(); err != nil {
			errors = append(errors, fmt.Sprintf("refinery: %v", err))
		}
	}

	// 3. Stop the witness
	witMgr := witness.NewManager(r)
	if running, _ := witMgr.IsRunning(); running {
		fmt.Printf("  Stopping witness...\n")
		if err := witMgr.Stop(); err != nil {
			errors = append(errors, fmt.Sprintf("witness: %v", err))
		}
	}

	if len(errors) > 0 {
		fmt.Printf("\n%s Some agents failed to stop:\n", style.Warning.Render("⚠"))
		for _, e := range errors {
			fmt.Printf("  - %s\n", e)
		}
		return fmt.Errorf("shutdown incomplete")
	}

	fmt.Printf("%s Rig %s shut down successfully\n", style.Success.Render("✓"), rigName)
	return nil
}

func runRigReboot(cmd *cobra.Command, args []string) error {
	rigName := args[0]

	fmt.Printf("Rebooting rig %s...\n\n", style.Bold.Render(rigName))

	// Shutdown first
	if err := runRigShutdown(cmd, args); err != nil {
		// If shutdown fails due to uncommitted work, propagate the error
		return err
	}

	fmt.Println() // Blank line between shutdown and boot

	// Boot
	if err := runRigBoot(cmd, args); err != nil {
		return fmt.Errorf("boot failed: %w", err)
	}

	fmt.Printf("\n%s Rig %s rebooted successfully\n", style.Success.Render("✓"), rigName)
	return nil
}

func runRigStatus(cmd *cobra.Command, args []string) error {
	var rigName string

	if len(args) > 0 {
		rigName = args[0]
	} else {
		// Infer rig from current directory
		roleInfo, err := GetRole()
		if err != nil {
			return fmt.Errorf("detecting rig from current directory: %w", err)
		}
		if roleInfo.Rig == "" {
			return fmt.Errorf("could not detect rig from current directory; please specify rig name")
		}
		rigName = roleInfo.Rig
	}

	// Get rig
	townRoot, r, err := getRig(rigName)
	if err != nil {
		return err
	}

	t := tmux.NewTmux()

	// Header
	fmt.Printf("%s\n", style.Bold.Render(rigName))

	// Operational state
	opState, opSource := getRigOperationalState(townRoot, rigName)
	if opState == "OPERATIONAL" {
		fmt.Printf("  Status: %s\n", style.Success.Render(opState))
	} else if opState == "PARKED" {
		fmt.Printf("  Status: %s (%s)\n", style.Warning.Render(opState), opSource)
	} else if opState == "DOCKED" {
		fmt.Printf("  Status: %s (%s)\n", style.Dim.Render(opState), opSource)
	}

	fmt.Printf("  Path: %s\n", r.Path)
	if r.Config != nil && r.Config.Prefix != "" {
		fmt.Printf("  Beads prefix: %s-\n", r.Config.Prefix)
	}
	fmt.Println()

	// Witness status
	fmt.Printf("%s\n", style.Bold.Render("Witness"))
	witMgr := witness.NewManager(r)
	witnessRunning, _ := witMgr.IsRunning()
	if witnessRunning {
		fmt.Printf("  %s running\n", style.Success.Render("●"))
	} else {
		fmt.Printf("  %s stopped\n", style.Dim.Render("○"))
	}
	fmt.Println()

	// Refinery status
	fmt.Printf("%s\n", style.Bold.Render("Refinery"))
	refMgr := refinery.NewManager(r)
	refineryRunning, _ := refMgr.IsRunning()
	if refineryRunning {
		fmt.Printf("  %s running\n", style.Success.Render("●"))
		// Show queue size
		queue, err := refMgr.Queue()
		if err == nil && len(queue) > 0 {
			fmt.Printf("  Queue: %d items\n", len(queue))
		}
	} else {
		fmt.Printf("  %s stopped\n", style.Dim.Render("○"))
	}
	fmt.Println()

	// Polecats
	polecatGit := git.NewGit(r.Path)
	polecatMgr := polecat.NewManager(r, polecatGit, t)
	polecats, err := polecatMgr.List()
	fmt.Printf("%s", style.Bold.Render("Polecats"))
	if err != nil || len(polecats) == 0 {
		fmt.Printf(" (none)\n")
	} else {
		fmt.Printf(" (%d)\n", len(polecats))
		for _, p := range polecats {
			sessionName := fmt.Sprintf("gt-%s-%s", rigName, p.Name)
			hasSession, _ := t.HasSession(sessionName)

			sessionIcon := style.Dim.Render("○")
			if hasSession {
				sessionIcon = style.Success.Render("●")
			}

			stateStr := string(p.State)
			if p.Issue != "" {
				stateStr = fmt.Sprintf("%s → %s", p.State, p.Issue)
			}

			fmt.Printf("  %s %s: %s\n", sessionIcon, p.Name, stateStr)
		}
	}
	fmt.Println()

	// Crew
	crewMgr := crew.NewManager(r, git.NewGit(townRoot))
	crewWorkers, err := crewMgr.List()
	fmt.Printf("%s", style.Bold.Render("Crew"))
	if err != nil || len(crewWorkers) == 0 {
		fmt.Printf(" (none)\n")
	} else {
		fmt.Printf(" (%d)\n", len(crewWorkers))
		for _, w := range crewWorkers {
			sessionName := crewSessionName(rigName, w.Name)
			hasSession, _ := t.HasSession(sessionName)

			sessionIcon := style.Dim.Render("○")
			if hasSession {
				sessionIcon = style.Success.Render("●")
			}

			// Get git info
			crewGit := git.NewGit(w.ClonePath)
			branch, _ := crewGit.CurrentBranch()
			gitStatus, _ := crewGit.Status()

			gitInfo := ""
			if gitStatus != nil && !gitStatus.Clean {
				gitInfo = style.Warning.Render(" (dirty)")
			}

			fmt.Printf("  %s %s: %s%s\n", sessionIcon, w.Name, branch, gitInfo)
		}
	}

	return nil
}

func runRigStop(cmd *cobra.Command, args []string) error {
	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		rigsConfig = &config.RigsConfig{Rigs: make(map[string]config.RigEntry)}
	}

	g := git.NewGit(townRoot)
	rigMgr := rig.NewManager(townRoot, rigsConfig, g)

	// Track results
	var succeeded []string
	var failed []string

	// Process each rig
	for _, rigName := range args {
		r, err := rigMgr.GetRig(rigName)
		if err != nil {
			fmt.Printf("%s Rig '%s' not found\n", style.Warning.Render("⚠"), rigName)
			failed = append(failed, rigName)
			continue
		}

		// Check all polecats for uncommitted work (unless nuclear)
		if !rigStopNuclear {
			polecatGit := git.NewGit(r.Path)
			polecatMgr := polecat.NewManager(r, polecatGit, nil) // nil tmux: just listing
			polecats, err := polecatMgr.List()
			if err == nil && len(polecats) > 0 {
				var problemPolecats []struct {
					name   string
					status *git.UncommittedWorkStatus
				}

				for _, p := range polecats {
					pGit := git.NewGit(p.ClonePath)
					status, err := pGit.CheckUncommittedWork()
					if err == nil && !status.Clean() {
						problemPolecats = append(problemPolecats, struct {
							name   string
							status *git.UncommittedWorkStatus
						}{p.Name, status})
					}
				}

				if len(problemPolecats) > 0 {
					fmt.Printf("\n%s Cannot stop %s - polecats have uncommitted work:\n", style.Warning.Render("⚠"), rigName)
					for _, pp := range problemPolecats {
						fmt.Printf("  %s: %s\n", style.Bold.Render(pp.name), pp.status.String())
					}
					failed = append(failed, rigName)
					continue
				}
			}
		}

		fmt.Printf("Stopping rig %s...\n", style.Bold.Render(rigName))

		var errors []string

		// 1. Stop all polecat sessions
		t := tmux.NewTmux()
		polecatMgr := polecat.NewSessionManager(t, r)
		infos, err := polecatMgr.List()
		if err == nil && len(infos) > 0 {
			fmt.Printf("  Stopping %d polecat session(s)...\n", len(infos))
			if err := polecatMgr.StopAll(rigStopForce); err != nil {
				errors = append(errors, fmt.Sprintf("polecat sessions: %v", err))
			}
		}

		// 2. Stop the refinery
		refMgr := refinery.NewManager(r)
		if running, _ := refMgr.IsRunning(); running {
			fmt.Printf("  Stopping refinery...\n")
			if err := refMgr.Stop(); err != nil {
				errors = append(errors, fmt.Sprintf("refinery: %v", err))
			}
		}

		// 3. Stop the witness
		witMgr := witness.NewManager(r)
		if running, _ := witMgr.IsRunning(); running {
			fmt.Printf("  Stopping witness...\n")
			if err := witMgr.Stop(); err != nil {
				errors = append(errors, fmt.Sprintf("witness: %v", err))
			}
		}

		if len(errors) > 0 {
			fmt.Printf("%s Some agents in %s failed to stop:\n", style.Warning.Render("⚠"), rigName)
			for _, e := range errors {
				fmt.Printf("  - %s\n", e)
			}
			failed = append(failed, rigName)
		} else {
			fmt.Printf("%s Rig %s stopped\n", style.Success.Render("✓"), rigName)
			succeeded = append(succeeded, rigName)
		}
	}

	// Summary
	if len(args) > 1 {
		fmt.Println()
		if len(succeeded) > 0 {
			fmt.Printf("%s Stopped: %s\n", style.Success.Render("✓"), strings.Join(succeeded, ", "))
		}
		if len(failed) > 0 {
			fmt.Printf("%s Failed: %s\n", style.Warning.Render("⚠"), strings.Join(failed, ", "))
			fmt.Printf("\nUse %s to force shutdown (DANGER: will lose work!)\n", style.Bold.Render("--nuclear"))
			return fmt.Errorf("some rigs failed to stop")
		}
	} else if len(failed) > 0 {
		fmt.Printf("\nUse %s to force shutdown (DANGER: will lose work!)\n", style.Bold.Render("--nuclear"))
		return fmt.Errorf("rig failed to stop")
	}

	return nil
}

func runRigRestart(cmd *cobra.Command, args []string) error {
	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	// Load rigs config
	rigsPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsPath)
	if err != nil {
		rigsConfig = &config.RigsConfig{Rigs: make(map[string]config.RigEntry)}
	}

	g := git.NewGit(townRoot)
	rigMgr := rig.NewManager(townRoot, rigsConfig, g)
	t := tmux.NewTmux()

	// Track results
	var succeeded []string
	var failed []string

	// Process each rig
	for _, rigName := range args {
		r, err := rigMgr.GetRig(rigName)
		if err != nil {
			fmt.Printf("%s Rig '%s' not found\n", style.Warning.Render("⚠"), rigName)
			failed = append(failed, rigName)
			continue
		}

		fmt.Printf("Restarting rig %s...\n", style.Bold.Render(rigName))

		// Check all polecats for uncommitted work (unless nuclear)
		if !rigRestartNuclear {
			polecatGit := git.NewGit(r.Path)
			polecatMgr := polecat.NewManager(r, polecatGit, nil) // nil tmux: just listing
			polecats, err := polecatMgr.List()
			if err == nil && len(polecats) > 0 {
				var problemPolecats []struct {
					name   string
					status *git.UncommittedWorkStatus
				}

				for _, p := range polecats {
					pGit := git.NewGit(p.ClonePath)
					status, err := pGit.CheckUncommittedWork()
					if err == nil && !status.Clean() {
						problemPolecats = append(problemPolecats, struct {
							name   string
							status *git.UncommittedWorkStatus
						}{p.Name, status})
					}
				}

				if len(problemPolecats) > 0 {
					fmt.Printf("\n%s Cannot restart %s - polecats have uncommitted work:\n", style.Warning.Render("⚠"), rigName)
					for _, pp := range problemPolecats {
						fmt.Printf("  %s: %s\n", style.Bold.Render(pp.name), pp.status.String())
					}
					failed = append(failed, rigName)
					continue
				}
			}
		}

		var stopErrors []string
		var startErrors []string

		// === STOP PHASE ===
		fmt.Printf("  Stopping...\n")

		// 1. Stop all polecat sessions
		polecatMgr := polecat.NewSessionManager(t, r)
		infos, err := polecatMgr.List()
		if err == nil && len(infos) > 0 {
			fmt.Printf("    Stopping %d polecat session(s)...\n", len(infos))
			if err := polecatMgr.StopAll(rigRestartForce); err != nil {
				stopErrors = append(stopErrors, fmt.Sprintf("polecat sessions: %v", err))
			}
		}

		// 2. Stop the refinery
		refMgr := refinery.NewManager(r)
		if running, _ := refMgr.IsRunning(); running {
			fmt.Printf("    Stopping refinery...\n")
			if err := refMgr.Stop(); err != nil {
				stopErrors = append(stopErrors, fmt.Sprintf("refinery: %v", err))
			}
		}

		// 3. Stop the witness
		witMgr := witness.NewManager(r)
		if running, _ := witMgr.IsRunning(); running {
			fmt.Printf("    Stopping witness...\n")
			if err := witMgr.Stop(); err != nil {
				stopErrors = append(stopErrors, fmt.Sprintf("witness: %v", err))
			}
		}

		if len(stopErrors) > 0 {
			fmt.Printf("  %s Stop errors:\n", style.Warning.Render("⚠"))
			for _, e := range stopErrors {
				fmt.Printf("    - %s\n", e)
			}
			failed = append(failed, rigName)
			continue
		}

		// === START PHASE ===
		fmt.Printf("  Starting...\n")

		var started []string
		var skipped []string

		// 1. Start the witness
		witnessSession := fmt.Sprintf("gt-%s-witness", rigName)
		witnessRunning, _ := t.HasSession(witnessSession)
		if witnessRunning {
			skipped = append(skipped, "witness")
		} else {
			fmt.Printf("    Starting witness...\n")
			if err := witMgr.Start(false, "", nil); err != nil {
				if err == witness.ErrAlreadyRunning {
					skipped = append(skipped, "witness")
				} else {
					fmt.Printf("    %s Failed to start witness: %v\n", style.Warning.Render("⚠"), err)
					startErrors = append(startErrors, fmt.Sprintf("witness: %v", err))
				}
			} else {
				started = append(started, "witness")
			}
		}

		// 2. Start the refinery
		refinerySession := fmt.Sprintf("gt-%s-refinery", rigName)
		refineryRunning, _ := t.HasSession(refinerySession)
		if refineryRunning {
			skipped = append(skipped, "refinery")
		} else {
			fmt.Printf("    Starting refinery...\n")
			if err := refMgr.Start(false, ""); err != nil {
				fmt.Printf("    %s Failed to start refinery: %v\n", style.Warning.Render("⚠"), err)
				startErrors = append(startErrors, fmt.Sprintf("refinery: %v", err))
			} else {
				started = append(started, "refinery")
			}
		}

		// Report results for this rig
		if len(started) > 0 {
			fmt.Printf("  %s Started: %s\n", style.Success.Render("✓"), strings.Join(started, ", "))
		}
		if len(skipped) > 0 {
			fmt.Printf("  %s Skipped: %s (already running)\n", style.Dim.Render("•"), strings.Join(skipped, ", "))
		}

		if len(startErrors) > 0 {
			fmt.Printf("  %s Start errors:\n", style.Warning.Render("⚠"))
			for _, e := range startErrors {
				fmt.Printf("    - %s\n", e)
			}
			failed = append(failed, rigName)
		} else {
			fmt.Printf("%s Rig %s restarted\n", style.Success.Render("✓"), rigName)
			succeeded = append(succeeded, rigName)
		}
		fmt.Println()
	}

	// Summary
	if len(args) > 1 {
		if len(succeeded) > 0 {
			fmt.Printf("%s Restarted: %s\n", style.Success.Render("✓"), strings.Join(succeeded, ", "))
		}
		if len(failed) > 0 {
			fmt.Printf("%s Failed: %s\n", style.Warning.Render("⚠"), strings.Join(failed, ", "))
			fmt.Printf("\nUse %s to force shutdown (DANGER: will lose work!)\n", style.Bold.Render("--nuclear"))
			return fmt.Errorf("some rigs failed to restart")
		}
	} else if len(failed) > 0 {
		fmt.Printf("\nUse %s to force shutdown (DANGER: will lose work!)\n", style.Bold.Render("--nuclear"))
		return fmt.Errorf("rig failed to restart")
	}

	return nil
}

// getRigOperationalState returns the operational state and source for a rig.
// It checks the wisp layer first (local/ephemeral), then rig bead labels (global).
// Returns state ("OPERATIONAL", "PARKED", or "DOCKED") and source ("local", "global - synced", or "default").
func getRigOperationalState(townRoot, rigName string) (state string, source string) {
	// Check wisp layer first (local/ephemeral overrides)
	wispConfig := wisp.NewConfig(townRoot, rigName)
	if status := wispConfig.GetString("status"); status != "" {
		switch strings.ToLower(status) {
		case "parked":
			return "PARKED", "local"
		case "docked":
			return "DOCKED", "local"
		}
	}

	// Check rig bead labels (global/synced)
	// Rig identity bead ID: <prefix>-rig-<name>
	// Look for status:docked or status:parked labels
	rigPath := filepath.Join(townRoot, rigName)
	rigBeadsDir := beads.ResolveBeadsDir(rigPath)
	bd := beads.NewWithBeadsDir(rigPath, rigBeadsDir)

	// Try to find the rig identity bead
	// Convention: <prefix>-rig-<rigName>
	if rigCfg, err := rig.LoadRigConfig(rigPath); err == nil && rigCfg.Beads != nil {
		rigBeadID := fmt.Sprintf("%s-rig-%s", rigCfg.Beads.Prefix, rigName)
		if issue, err := bd.Show(rigBeadID); err == nil {
			for _, label := range issue.Labels {
				if strings.HasPrefix(label, "status:") {
					statusValue := strings.TrimPrefix(label, "status:")
					switch strings.ToLower(statusValue) {
					case "docked":
						return "DOCKED", "global - synced"
					case "parked":
						return "PARKED", "global - synced"
					}
				}
			}
		}
	}

	// Default: operational
	return "OPERATIONAL", "default"
}

func runRigValidate(cmd *cobra.Command, args []string) error {
	var rigName string

	if len(args) > 0 {
		rigName = args[0]
	} else {
		// Infer rig from current directory
		roleInfo, err := GetRole()
		if err != nil {
			return fmt.Errorf("detecting rig from current directory: %w", err)
		}
		if roleInfo.Rig == "" {
			return fmt.Errorf("could not detect rig from current directory; please specify rig name")
		}
		rigName = roleInfo.Rig
	}

	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	rigPath := filepath.Join(townRoot, rigName)

	fmt.Printf("Validating rig %s...\n\n", style.Bold.Render(rigName))

	var hasErrors, hasWarnings bool

	// Check rig directory exists
	if _, err := os.Stat(rigPath); os.IsNotExist(err) {
		fmt.Printf("  %s Rig directory: %s\n", style.Error.Render("[FAIL]"), "not found")
		return fmt.Errorf("rig directory not found: %s", rigPath)
	}
	fmt.Printf("  %s Rig directory: %s\n", style.Success.Render("[OK]"), rigPath)

	// Check registry
	rigsJsonPath := filepath.Join(townRoot, "mayor", "rigs.json")
	rigsConfig, err := config.LoadRigsConfig(rigsJsonPath)
	if err != nil {
		fmt.Printf("  %s Registry: cannot load rigs.json\n", style.Warning.Render("[WARN]"))
		hasWarnings = true
	} else if _, exists := rigsConfig.Rigs[rigName]; !exists {
		fmt.Printf("  %s Registry: rig not registered in rigs.json\n", style.Warning.Render("[WARN]"))
		hasWarnings = true
	} else {
		fmt.Printf("  %s Registry: registered\n", style.Success.Render("[OK]"))
	}

	// Check .beads/ directory
	beadsDir := filepath.Join(rigPath, ".beads")
	if _, err := os.Stat(beadsDir); os.IsNotExist(err) {
		fmt.Printf("  %s .beads/ directory: missing\n", style.Error.Render("[FAIL]"))
		hasErrors = true
	} else {
		fmt.Printf("  %s .beads/ directory: present\n", style.Success.Render("[OK]"))

		// Check .beads/config.yaml
		beadsConfig := filepath.Join(beadsDir, "config.yaml")
		if _, err := os.Stat(beadsConfig); os.IsNotExist(err) {
			fmt.Printf("  %s .beads/config.yaml: missing\n", style.Error.Render("[FAIL]"))
			hasErrors = true
		} else {
			// Read and validate prefix
			content, err := os.ReadFile(beadsConfig)
			if err != nil {
				fmt.Printf("  %s .beads/config.yaml: cannot read\n", style.Error.Render("[FAIL]"))
				hasErrors = true
			} else {
				if strings.Contains(string(content), "prefix:") {
					fmt.Printf("  %s .beads/config.yaml: valid\n", style.Success.Render("[OK]"))
				} else {
					fmt.Printf("  %s .beads/config.yaml: missing prefix\n", style.Warning.Render("[WARN]"))
					hasWarnings = true
				}
			}
		}

		// Check .beads/issues.jsonl
		issuesJsonl := filepath.Join(beadsDir, "issues.jsonl")
		if _, err := os.Stat(issuesJsonl); os.IsNotExist(err) {
			fmt.Printf("  %s .beads/issues.jsonl: missing\n", style.Warning.Render("[WARN]"))
			hasWarnings = true
		} else {
			fmt.Printf("  %s .beads/issues.jsonl: present\n", style.Success.Render("[OK]"))
		}
	}

	// Check crew/ directory
	crewDir := filepath.Join(rigPath, "crew")
	if _, err := os.Stat(crewDir); os.IsNotExist(err) {
		fmt.Printf("  %s crew/ directory: missing\n", style.Warning.Render("[WARN]"))
		hasWarnings = true
	} else {
		fmt.Printf("  %s crew/ directory: present\n", style.Success.Render("[OK]"))
	}

	// Check config file (config.yaml or config.json)
	configYaml := filepath.Join(rigPath, "config.yaml")
	configJson := filepath.Join(rigPath, "config.json")
	hasConfigYaml := pathExists(configYaml)
	hasConfigJson := pathExists(configJson)
	if !hasConfigYaml && !hasConfigJson {
		fmt.Printf("  %s Config file: missing (neither config.yaml nor config.json)\n", style.Warning.Render("[WARN]"))
		hasWarnings = true
	} else {
		if hasConfigYaml {
			fmt.Printf("  %s config.yaml: present\n", style.Success.Render("[OK]"))
		}
		if hasConfigJson {
			fmt.Printf("  %s config.json: present\n", style.Success.Render("[OK]"))
		}
	}

	// Check optional directories
	fmt.Printf("\n  Optional components:\n")

	formulasDir := filepath.Join(rigPath, "formulas")
	if pathExists(formulasDir) {
		fmt.Printf("  %s formulas/: present\n", style.Success.Render("[OK]"))
	} else {
		fmt.Printf("  %s formulas/: not present\n", style.Dim.Render("[--]"))
	}

	plansDir := filepath.Join(rigPath, "plans")
	if pathExists(plansDir) {
		fmt.Printf("  %s plans/: present\n", style.Success.Render("[OK]"))
	} else {
		fmt.Printf("  %s plans/: not present\n", style.Dim.Render("[--]"))
	}

	claudeDir := filepath.Join(rigPath, ".claude")
	if pathExists(claudeDir) {
		fmt.Printf("  %s .claude/: present\n", style.Success.Render("[OK]"))
	} else {
		fmt.Printf("  %s .claude/: not present\n", style.Dim.Render("[--]"))
	}

	claudeMd := filepath.Join(rigPath, "CLAUDE.md")
	if pathExists(claudeMd) {
		fmt.Printf("  %s CLAUDE.md: present\n", style.Success.Render("[OK]"))
	} else {
		fmt.Printf("  %s CLAUDE.md: not present\n", style.Dim.Render("[--]"))
	}

	// Summary
	fmt.Println()
	if hasErrors {
		fmt.Printf("%s Validation failed - rig has structural issues\n", style.Error.Render("✗"))
		fmt.Printf("Run %s to attempt automatic repair\n", style.Bold.Render("gt rig repair "+rigName))
		return fmt.Errorf("validation failed")
	} else if hasWarnings {
		fmt.Printf("%s Validation passed with warnings\n", style.Warning.Render("⚠"))
		return nil
	}

	fmt.Printf("%s Rig is healthy\n", style.Success.Render("✓"))
	return nil
}

func runRigRepair(cmd *cobra.Command, args []string) error {
	var rigName string

	if len(args) > 0 {
		rigName = args[0]
	} else {
		// Infer rig from current directory
		roleInfo, err := GetRole()
		if err != nil {
			return fmt.Errorf("detecting rig from current directory: %w", err)
		}
		if roleInfo.Rig == "" {
			return fmt.Errorf("could not detect rig from current directory; please specify rig name")
		}
		rigName = roleInfo.Rig
	}

	// Find workspace
	townRoot, err := workspace.FindFromCwdOrError()
	if err != nil {
		return fmt.Errorf("not in a Gas Town workspace: %w", err)
	}

	rigPath := filepath.Join(townRoot, rigName)

	// Check rig directory exists
	if _, err := os.Stat(rigPath); os.IsNotExist(err) {
		return fmt.Errorf("rig directory not found: %s", rigPath)
	}

	fmt.Printf("Checking rig %s for repairs...\n\n", style.Bold.Render(rigName))

	var repairs []struct {
		desc   string
		action func() error
	}

	// Check .beads/ directory
	beadsDir := filepath.Join(rigPath, ".beads")
	if _, err := os.Stat(beadsDir); os.IsNotExist(err) {
		repairs = append(repairs, struct {
			desc   string
			action func() error
		}{
			desc: "Create .beads/ directory",
			action: func() error {
				return os.MkdirAll(beadsDir, 0755)
			},
		})
	}

	// Check .beads/config.yaml
	beadsConfig := filepath.Join(beadsDir, "config.yaml")
	if !pathExists(beadsConfig) && pathExists(beadsDir) {
		// Try to get prefix from rigs.json
		prefix := "xx" // default
		rigsJsonPath := filepath.Join(townRoot, "mayor", "rigs.json")
		if rigsConfig, err := config.LoadRigsConfig(rigsJsonPath); err == nil {
			if entry, exists := rigsConfig.Rigs[rigName]; exists && entry.BeadsConfig != nil {
				prefix = entry.BeadsConfig.Prefix
			}
		}
		repairs = append(repairs, struct {
			desc   string
			action func() error
		}{
			desc: fmt.Sprintf("Create .beads/config.yaml (prefix: %s)", prefix),
			action: func() error {
				content := fmt.Sprintf("prefix: %s\n", prefix)
				return os.WriteFile(beadsConfig, []byte(content), 0644)
			},
		})
	}

	// Check .beads/issues.jsonl
	issuesJsonl := filepath.Join(beadsDir, "issues.jsonl")
	if !pathExists(issuesJsonl) && pathExists(beadsDir) {
		repairs = append(repairs, struct {
			desc   string
			action func() error
		}{
			desc: "Create empty .beads/issues.jsonl",
			action: func() error {
				return os.WriteFile(issuesJsonl, []byte{}, 0644)
			},
		})
	}

	// Check crew/ directory
	crewDir := filepath.Join(rigPath, "crew")
	if _, err := os.Stat(crewDir); os.IsNotExist(err) {
		repairs = append(repairs, struct {
			desc   string
			action func() error
		}{
			desc: "Create crew/ directory",
			action: func() error {
				return os.MkdirAll(crewDir, 0755)
			},
		})
	}

	if len(repairs) == 0 {
		fmt.Printf("%s No repairs needed - rig structure is valid\n", style.Success.Render("✓"))
		return nil
	}

	// Show what will be repaired
	fmt.Printf("Found %d issue(s) to repair:\n\n", len(repairs))
	for i, r := range repairs {
		fmt.Printf("  %d. %s\n", i+1, r.desc)
	}
	fmt.Println()

	if rigRepairDryRun {
		fmt.Printf("%s Dry run - no changes made\n", style.Dim.Render("[dry-run]"))
		return nil
	}

	// Confirm unless --force
	if !rigRepairForce {
		fmt.Printf("Proceed with repairs? [y/N] ")
		var response string
		fmt.Scanln(&response)
		if strings.ToLower(response) != "y" && strings.ToLower(response) != "yes" {
			fmt.Println("Aborted.")
			return nil
		}
	}

	// Execute repairs
	var repaired, failed int
	for _, r := range repairs {
		if err := r.action(); err != nil {
			fmt.Printf("  %s %s: %v\n", style.Error.Render("✗"), r.desc, err)
			failed++
		} else {
			fmt.Printf("  %s %s\n", style.Success.Render("✓"), r.desc)
			repaired++
		}
	}

	fmt.Println()
	if failed > 0 {
		fmt.Printf("%s Repaired %d of %d issues (%d failed)\n",
			style.Warning.Render("⚠"), repaired, len(repairs), failed)
		return fmt.Errorf("some repairs failed")
	}

	fmt.Printf("%s Repaired %d issues\n", style.Success.Render("✓"), repaired)
	return nil
}
