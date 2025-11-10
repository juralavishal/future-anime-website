// --- Send OTP ---
async function sendOTP() {
  const email = document.getElementById("email").value;
  if (!email) {
    alert("Please enter your email!");
    return;
  }

  try {
    const res = await fetch("/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    if (data.ok) {
      localStorage.setItem("userEmail", email);
      alert("✅ OTP sent to your email!");
      window.location.href = "otp.html";
    } else {
      alert("❌ Failed to send OTP. Try again.");
    }
  } catch (err) {
    alert("Error sending OTP. Check your connection.");
    console.error(err);
  }
}

// --- Verify OTP ---
async function verifyOTP() {
  const email = localStorage.getItem("userEmail");
  const otp = document.getElementById("otp").value;

  try {
    const res = await fetch("/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });

    const data = await res.json();
    if (data.ok) {
      alert("✅ OTP Verified Successfully!");
      window.location.href = "upload.html";
    } else {
      alert("❌ Invalid OTP. Try again!");
    }
  } catch (err) {
    alert("Server error. Try again later.");
    console.error(err);
  }
}

// --- Upload and Make Funny ---
async function uploadPhoto() {
  const email = localStorage.getItem("userEmail");
  const fileInput = document.getElementById("photo");

  if (!fileInput.files.length) {
    alert("Please select a photo!");
    return;
  }

  const formData = new FormData();
  formData.append("email", email);
  formData.append("photo", fileInput.files[0]);

  try {
    const res = await fetch("/upload-image", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (data.ok) {
      alert("😂 Funny image sent to your email!");
    } else {
      alert("❌ Failed to generate funny image.");
    }
  } catch (err) {
    alert("Error uploading photo. Try again!");
    console.error(err);
  }
}