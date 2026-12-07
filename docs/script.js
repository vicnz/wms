// Initialize Lucide icons from CDN
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    lucide.createIcons()
  }

  // Automatically set the current year in the footer
  const yearEl = document.getElementById('current-year')
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear()
  }

  // Replace with your GitHub username/org and repository name
  loadLatestRelease('vicnz', 'wms');
})

// Handle download button click
function triggerDownloadNotice() {
  const feedback = document.getElementById('download-feedback')
  if (feedback) {
    feedback.classList.remove('hidden')
  }
  window.location.href = `https://github.com/vicnz/wms/releases`;

  // Replace this URL with your actual installer file path or GitHub Release asset link:
  // window.location.href = "https://github.com/your-username/hydro-manager/releases/latest/download/Hydro-Manager-Setup.exe";
}

async function loadLatestRelease(owner, repo) {
  const versionEl = document.getElementById('app-version')
  const downloadBtn = document.getElementById('hero-download-btn')
  if (!versionEl) return

  const url = `https://api.github.com/repos/${owner}/${repo}/releases/latest`

  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json'
      }
    })

    if (!response.ok) {
      throw new Error(`GitHub API responded with ${response.status}`)
    }

    const release = await response.json()

    // tag_name is usually something like "v1.2.0" or "1.2.0"
    const rawTag = release.tag_name || release.name
    if (rawTag) {
      const formattedVersion = rawTag.startsWith('v') ? rawTag : `v${rawTag}`
      versionEl.textContent = `Windows Desktop Application • ${formattedVersion}`
    }

    // Optional: point the download button directly to the .exe asset in the release
    if (downloadBtn && Array.isArray(release.assets)) {
      const exeAsset = release.assets.find((asset) => asset.name.toLowerCase().endsWith('.exe'))
      if (exeAsset && exeAsset.browser_download_url) {
        downloadBtn.href = exeAsset.browser_download_url
        downloadBtn.setAttribute('download', exeAsset.name)
      }
    }
  } catch (err) {
    // Keep the fallback text already in HTML if offline or rate-limited
    console.warn('Could not fetch latest GitHub release:', err)
  }
}
