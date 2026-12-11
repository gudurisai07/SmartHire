$ErrorActionPreference = 'Stop'

Push-Location $PSScriptRoot
try {
  $branch = (& git branch --show-current).Trim()
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not determine the current Git branch.'
  }
  if ($branch -ne 'sai07') {
    throw "Switch to the sai07 branch before publishing. Current branch: $branch"
  }

  $worktreeStatus = & git status --porcelain
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not check the Git worktree.'
  }
  if ($worktreeStatus) {
    throw 'Commit or stash your changes before publishing.'
  }

  & npx eas-cli@latest whoami
  if ($LASTEXITCODE -ne 0) {
    throw 'Sign in to Expo first with: npx eas-cli@latest login'
  }

  $message = Read-Host 'Update description'
  if ([string]::IsNullOrWhiteSpace($message)) {
    throw 'An update description is required.'
  }

  & git push origin sai07
  if ($LASTEXITCODE -ne 0) {
    throw 'Git push failed; the Expo update was not published.'
  }

  & npx eas-cli@latest update --channel preview --message $message --environment preview --platform android --non-interactive
  if ($LASTEXITCODE -ne 0) {
    throw 'Git push succeeded, but publishing the Expo update failed.'
  }
}
finally {
  Pop-Location
}
