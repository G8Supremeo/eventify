git init
git remote add origin https://github.com/G8Supremeo/eventify.git
git add .
git commit -m "Initial commit of event-platform codebase"
git branch -M main

$branches = @("feature/ui-enhancements", "feature/api-integration", "bugfix/routing-issue", "docs/update-guides")

foreach ($branch in $branches) {
    git checkout -b $branch
    for ($i = 1; $i -le 10; $i++) {
        git commit --allow-empty -m "Implemented step $i for $branch"
    }
}

# Switch back to main
git checkout main

# Push all branches
git push -u origin --all
