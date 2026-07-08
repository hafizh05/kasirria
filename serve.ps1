param(
  [int]$Port = 4173
)

$root = (Get-Location).Path
$server = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
$server.Start()
Write-Host "Kasir Serbaguna berjalan di http://localhost:$Port/"

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".js" = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
  ".svg" = "image/svg+xml"
  ".png" = "image/png"
  ".jpg" = "image/jpeg"
  ".jpeg" = "image/jpeg"
}

while ($true) {
  $client = $server.AcceptTcpClient()
  $stream = $client.GetStream()
  $reader = [System.IO.StreamReader]::new($stream)
  $requestLine = $reader.ReadLine()

  if ([string]::IsNullOrWhiteSpace($requestLine)) {
    $client.Close()
    continue
  }

  while ($reader.Peek() -gt -1) {
    $line = $reader.ReadLine()
    if ([string]::IsNullOrEmpty($line)) { break }
  }

  $parts = $requestLine.Split(" ")
  $requestPath = $parts[1].Split("?")[0].TrimStart("/")
  $requestPath = [System.Uri]::UnescapeDataString($requestPath)
  if ([string]::IsNullOrWhiteSpace($requestPath)) {
    $requestPath = "index.html"
  }

  $filePath = Join-Path $root $requestPath
  $resolved = Resolve-Path -LiteralPath $filePath -ErrorAction SilentlyContinue
  $status = "200 OK"

  if ($null -eq $resolved -or -not $resolved.Path.StartsWith($root)) {
    $status = "404 Not Found"
    $contentType = "text/plain; charset=utf-8"
    $bytes = [System.Text.Encoding]::UTF8.GetBytes("Not found")
  } else {
    $extension = [System.IO.Path]::GetExtension($resolved.Path).ToLowerInvariant()
    $contentType = $mime[$extension]
    if ([string]::IsNullOrWhiteSpace($contentType)) {
      $contentType = "application/octet-stream"
    }
    $bytes = [System.IO.File]::ReadAllBytes($resolved.Path)
  }

  $header = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $stream.Write($headerBytes, 0, $headerBytes.Length)
  $stream.Write($bytes, 0, $bytes.Length)
  $stream.Close()
  $client.Close()
}
