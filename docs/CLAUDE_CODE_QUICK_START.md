# Claude Code Quick Start Guide

**TL;DR** - Get productive with Claude Code in 5 minutes.

---

## 🚀 Quick Command Reference

### Most Used Commands

```bash
# Generate tests for any file
/generate-tests src/path/to/file.ts

# Refactor code following best practices
/refactor-code src/path/to/file.ts

# Get bash command help
/bash-helper "topic"

# Create pull request
/create-pr

# Review code before committing
/code-review .

# Design database schema
/design-database-schema "feature name"
```

---

## 🤖 Most Useful Agents

Launch these via the Task tool for specialized help:

### For Code Quality
- **code-reviewer** - Comprehensive code review
- **test-engineer** - Complete testing strategy
- **debugger** - Troubleshooting expert

### For Development
- **frontend-developer** - React/Next.js specialist
- **database-architect** - Schema design expert
- **database-optimization** - Performance tuning

### For Analysis
- **architect-review** - System design guidance
- **prompt-engineer** - AI optimization

---

## 📋 Common Workflows

### 1. Building a New Feature (5 steps)

```bash
1. /create-prd "feature description"
2. /design-database-schema "feature name"
3. # Launch frontend-developer agent
4. /generate-tests src/features/new-feature/
5. /create-pr
```

### 2. Fixing a Bug (3 steps)

```bash
1. /ultra-think "bug description"
2. # Launch debugger agent
3. /generate-tests src/path/to/fixed-code.ts
```

### 3. Refactoring Code (4 steps)

```bash
1. /code-review src/path/
2. /refactor-code src/path/to/file.ts
3. # Launch test-engineer agent
4. /create-pr
```

---

## 💡 Pro Tips

### Command Tips
- Use `/all-tools` to see everything available
- Use `/prime` before complex tasks
- Chain commands for complete workflows

### Agent Tips
- Be specific with your requests
- One task per agent launch
- Always review agent output
- Iterate with follow-up questions

### Performance
- Commands are fast, agents are thorough
- Use commands for routine tasks
- Use agents for complex problems
- Check token budget for large tasks

---

## 📚 Full Documentation

- **Complete Setup Guide**: `/docs/CLAUDE_CODE_SETUP.md`
- **Project README**: `/README.md`
- **Changelog**: `/CHANGELOG.md`

---

## 🆘 Quick Troubleshooting

**Command not working?**
```bash
ls .claude/commands/  # Verify it exists
# Restart Claude Code if needed
```

**Agent not responding?**
- Check token budget
- Simplify your request
- Break into smaller tasks

**Need help?**
```bash
/bash-helper "what you need"
/all-tools  # See everything available
```

---

**Last Updated:** October 14, 2025

Get the full guide at `/docs/CLAUDE_CODE_SETUP.md`
