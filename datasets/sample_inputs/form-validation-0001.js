function validateUserInput(formData) {
  var errors = [];
  
  if (!formData.email || formData.email.length === 0) {
    errors.push("Email is required");
  }
  
  if (formData.email && !formData.email.includes("@")) {
    errors.push("Please enter a valid email address");
  }
  
  if (!formData.password || formData.password.length < 6) {
    errors.push("Password must be at least 6 characters long");
  }
  
  if (formData.password !== formData.confirmPassword) {
    errors.push("Passwords do not match");
  }
  
  return errors;
}

function submitForm() {
  var formData = {
    email: document.getElementById("email").value,
    password: document.getElementById("password").value,
    confirmPassword: document.getElementById("confirmPassword").value,
    fullName: document.getElementById("fullName").value
  };
  
  var validationErrors = validateUserInput(formData);
  
  if (validationErrors.length > 0) {
    alert("Please fix the following errors:\n" + validationErrors.join("\n"));
    return false;
  }
  
  // Submit form data via AJAX
  fetch("/api/users/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(formData)
  }).then(function(response) {
    if (response.ok) {
      alert("Registration successful!");
      window.location.href = "/login";
    } else {
      alert("Registration failed. Please try again.");
    }
  });
  
  return false;
}

document.addEventListener("DOMContentLoaded", function() {
  var form = document.getElementById("registrationForm");
  form.onsubmit = submitForm;
});