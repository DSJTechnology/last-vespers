param([string]$Roles,[string]$Shots,[int]$W=352,[string]$Out='grid')
Add-Type -AssemblyName System.Drawing
$names=$Roles.Split(',')
$kinds=$Shots.Split(',')
$h=[int]($W*896/736)
$grid=New-Object System.Drawing.Bitmap ($W*$kinds.Length),($h*$names.Length)
$graphics=[System.Drawing.Graphics]::FromImage($grid)
$graphics.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
for($i=0;$i -lt $names.Length;$i++){
 for($j=0;$j -lt $kinds.Length;$j++){
  $file=Join-Path $PWD ("review/cast/"+$names[$i]+"-"+$kinds[$j]+".png")
  $image=[System.Drawing.Image]::FromFile($file)
  $graphics.DrawImage($image,($j*$W),($i*$h),$W,$h)
  $image.Dispose()
 }
}
$graphics.Dispose()
$grid.Save((Join-Path $PWD "review/cast/$Out.png"),[System.Drawing.Imaging.ImageFormat]::Png)
$grid.Dispose()
