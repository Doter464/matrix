<#
  Tiny static file server for local development (no Node or Python needed).
  Usage: powershell -NoProfile -ExecutionPolicy Bypass -File tools/serve.ps1 [-Port 5173]
  Then open http://localhost:5173/  (tests: http://localhost:5173/tests/)
#>
param(
  [int]$Port = 5173,
  [string]$Root = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = 'Stop'

$mimeTypes = @{
  '.html'        = 'text/html; charset=utf-8'
  '.js'          = 'text/javascript; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.md'          = 'text/plain; charset=utf-8'
  '.svg'         = 'image/svg+xml'
  '.png'         = 'image/png'
  '.ico'         = 'image/x-icon'
  '.woff2'       = 'font/woff2'
  '.webmanifest' = 'application/manifest+json'
}

$rootFull = [System.IO.Path]::GetFullPath($Root).TrimEnd('\') + '\'
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $rootFull at http://localhost:$Port/"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $response = $context.Response
    try {
      $urlPath = [System.Uri]::UnescapeDataString($context.Request.Url.AbsolutePath)
      $target = [System.IO.Path]::GetFullPath([System.IO.Path]::Combine($rootFull, $urlPath.TrimStart('/')))

      if (-not $target.StartsWith($rootFull.TrimEnd('\'), [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
      }
      elseif (Test-Path -LiteralPath $target -PathType Container) {
        if (-not $urlPath.EndsWith('/')) {
          $response.StatusCode = 301
          $response.RedirectLocation = $urlPath + '/'
        }
        else {
          $target = Join-Path $target 'index.html'
        }
      }

      if ($response.StatusCode -eq 200) {
        if (Test-Path -LiteralPath $target -PathType Leaf) {
          $extension = [System.IO.Path]::GetExtension($target).ToLowerInvariant()
          $response.ContentType = if ($mimeTypes.ContainsKey($extension)) { $mimeTypes[$extension] } else { 'application/octet-stream' }
          $response.Headers.Add('Cache-Control', 'no-store')
          $bytes = [System.IO.File]::ReadAllBytes($target)
          $response.ContentLength64 = $bytes.Length
          $response.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        else {
          $response.StatusCode = 404
        }
      }
    }
    catch {
      $response.StatusCode = 500
    }
    finally {
      $response.Close()
    }
  }
}
finally {
  $listener.Stop()
}
