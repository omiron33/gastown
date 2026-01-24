# Windows PC Setup Guide - Cipherphall Render Node

This guide sets up your Windows PC as a remote Blender render/compute node controlled from your Mac.

## Quick Overview

```
Mac (shanes-mac-mini) ──Tailscale──▶ Windows PC (render node)
     │                                    │
     ├─ Submit jobs via SSH               ├─ Blender headless
     ├─ Sync files via rsync              ├─ NVIDIA GPU (CUDA/OptiX)
     └─ Monitor progress                  └─ Worker service
```

---

## Step 1: Install Tailscale on Windows

1. Download from: https://tailscale.com/download/windows
2. Run installer
3. Sign in with the **same account** as your Mac (Apple ID relay)
4. After connecting, note your PC's Tailscale IP (100.x.x.x) and hostname

**Verify from Mac:**
```bash
tailscale status
# Should show your PC now
```

---

## Step 2: Enable OpenSSH Server on Windows

PowerShell (Run as Administrator):
```powershell
# Install OpenSSH Server
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0

# Start and enable the service
Start-Service sshd
Set-Service -Name sshd -StartupType 'Automatic'

# Confirm it's running
Get-Service sshd
```

**Test from Mac:**
```bash
# Replace with your PC's Tailscale hostname or IP
ssh YourWindowsUsername@your-pc-tailscale-hostname
```

---

## Step 3: Set Up SSH Keys (No Password Login)

**On your Mac:**
```bash
# Generate key if you don't have one
ssh-keygen -t ed25519 -C "shanes-mac-mini"

# Copy to Windows PC
ssh-copy-id YourWindowsUsername@your-pc-tailscale-hostname

# Or manually: copy contents of ~/.ssh/id_ed25519.pub
# to Windows: C:\Users\YourUsername\.ssh\authorized_keys
```

**Test passwordless login:**
```bash
ssh YourWindowsUsername@your-pc-tailscale-hostname "echo 'SSH working!'"
```

---

## Step 4: Install Blender on Windows

### Option A: Microsoft Store (Easiest)
- Search "Blender" in Microsoft Store, install latest (4.x)

### Option B: Direct Download
- https://www.blender.org/download/
- Install to default location: `C:\Program Files\Blender Foundation\Blender 4.x\`

### Add Blender to PATH

PowerShell (Admin):
```powershell
# Adjust version number as needed
$blenderPath = "C:\Program Files\Blender Foundation\Blender 4.3"
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";$blenderPath", "Machine")
```

**Verify:**
```powershell
# New terminal window
blender --version
```

---

## Step 5: Configure Blender for GPU Rendering

1. Open Blender GUI once
2. Edit → Preferences → System → Cycles Render Devices
3. Select **CUDA** or **OptiX** (OptiX is faster on RTX cards)
4. Check your NVIDIA GPU
5. Save Preferences

**Test GPU from command line:**
```powershell
blender --background --python-expr "import bpy; bpy.context.preferences.addons['cycles'].preferences.get_devices(); print([d.name for d in bpy.context.preferences.addons['cycles'].preferences.devices])"
```

---

## Step 6: Create Project Directory

```powershell
# Create the render factory workspace
mkdir C:\cipherphall
mkdir C:\cipherphall\projects
mkdir C:\cipherphall\jobs\pending
mkdir C:\cipherphall\jobs\running
mkdir C:\cipherphall\jobs\done
mkdir C:\cipherphall\jobs\failed
mkdir C:\cipherphall\logs
mkdir C:\cipherphall\scripts
```

---

## Step 7: Install Worker Script

Copy the worker script to `C:\cipherphall\scripts\worker.py` (provided separately).

**Run worker manually for testing:**
```powershell
cd C:\cipherphall
python scripts\worker.py
```

**Set up as Windows Service (optional, for auto-start):**
Use Task Scheduler or NSSM to run the worker on startup.

---

## Step 8: Test the Pipeline

**From Mac:**
```bash
# Test SSH + Blender
ssh YourWindowsUsername@your-pc "blender --version"

# Test a simple render
ssh YourWindowsUsername@your-pc "cd C:\cipherphall && blender --background --python-expr \"import bpy; bpy.ops.mesh.primitive_cube_add(); bpy.ops.wm.save_as_mainfile(filepath='C:/cipherphall/test.blend')\""
```

---

## Network Info to Provide

Once setup is complete, run this on your PC and share the output:

```powershell
# Get Tailscale info
tailscale status

# Get Windows username
whoami

# Verify Blender
blender --version
```

Share:
- Tailscale hostname (e.g., `desktop-abc123`)
- Tailscale IP (e.g., `100.x.x.x`)
- Windows username
- Blender version

---

## Troubleshooting

### SSH Connection Refused
- Ensure `sshd` service is running: `Get-Service sshd`
- Check Windows Firewall allows port 22
- Try Tailscale IP directly instead of hostname

### Blender Not Found
- Verify PATH includes Blender directory
- Try full path: `"C:\Program Files\Blender Foundation\Blender 4.3\blender.exe" --version`

### GPU Not Detected
- Update NVIDIA drivers
- Ensure Blender Preferences → System → CUDA is enabled
- Check `nvidia-smi` shows your GPU

### File Sync Issues
- Ensure Windows paths use forward slashes in scripts or escape backslashes
- Use rsync with `-e ssh` for secure transfer
