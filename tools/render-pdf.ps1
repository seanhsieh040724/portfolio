$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing

$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq "IAsyncOperation``1"
})[0]
$asTaskAction = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq "IAsyncAction"
})[0]

function Await($op, $type) {
  $task = $asTaskGeneric.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait(-1) | Out-Null
  return $task.Result
}
function AwaitAction($op) {
  $task = $asTaskAction.Invoke($null, @($op))
  $task.Wait(-1) | Out-Null
}

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$srcDir = "C:\Users\seanh\OneDrive\桌面\作品集"
$root = "C:\Users\seanh\portfolio\works"

function Save-Page($pdf, $index, $dest) {
  $page = $pdf.GetPage([uint32]$index)
  $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
  $options = New-Object Windows.Data.Pdf.PdfPageRenderOptions
  $options.DestinationWidth = [uint32]1600
  AwaitAction ($page.RenderToStreamAsync($stream, $options))
  $stream.Seek(0) | Out-Null
  $reader = New-Object Windows.Storage.Streams.DataReader ($stream.GetInputStreamAt(0))
  $size = [uint32]$stream.Size
  $null = Await ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  $ms = New-Object System.IO.MemoryStream(,$bytes)
  $img = [System.Drawing.Image]::FromStream($ms)
  $dir = Split-Path $dest
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $ep = New-Object System.Drawing.Imaging.EncoderParameters 1
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, [long]80)
  $img.Save($dest, $codec, $ep)
  $img.Dispose()
  $ms.Dispose()
  $reader.Dispose()
  $stream.Dispose()
  $page.Dispose()
  Write-Output "WROTE $dest"
}

function Open-Pdf($name) {
  $path = Join-Path $srcDir $name
  $storage = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
  return Await ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($storage)) ([Windows.Data.Pdf.PdfDocument])
}

$pdf = Open-Pdf "a.pdf"
for ($i = 0; $i -lt $pdf.PageCount; $i++) {
  Save-Page $pdf $i (Join-Path $root ("mezzanine\{0:d2}.jpg" -f ($i + 1)))
}

$pdf = Open-Pdf "產設表板(420 x 297 公釐).pdf"
Save-Page $pdf 0 (Join-Path $root "blossom\01.jpg")
Save-Page $pdf 1 (Join-Path $root "heatmate\01.jpg")

$pdf = Open-Pdf "你的段落文字 (3).pdf"
Save-Page $pdf 0 (Join-Path $root "aura\01.jpg")
Save-Page $pdf 1 (Join-Path $root "snapbox\01.jpg")
if ($pdf.PageCount -gt 2) {
  Save-Page $pdf 2 (Join-Path $root "_page3\01.jpg")
}

$pdf = Open-Pdf "ACERIS-CIS.pdf"
for ($i = 0; $i -lt $pdf.PageCount; $i++) {
  Save-Page $pdf $i (Join-Path $root ("aceris\{0:d2}.jpg" -f ($i + 1)))
}
