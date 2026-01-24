const form = document.getElementById('auth-form');
const pageTitle = document.getElementById('page-title');
const submitBtn = document.getElementById('submit-btn');
const toggleText = document.getElementById('toggle-text');
const toggleAction = document.getElementById('toggle-action');
const nameGroup = document.getElementById('name-group');
const nameInput = document.getElementById('name');
const roleBtns = document.querySelectorAll('.role-btn');

let isLogin = true;
let currentRole = 'student';

function setRole(role) {
    currentRole = role;
    roleBtns.forEach(btn => {
        if (btn.dataset.role === role) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

function toggleMode() {
    isLogin = !isLogin;

    if (isLogin) {
        pageTitle.innerText = "Welcome Back";
        submitBtn.innerText = "Login";
        toggleText.innerText = "Don't have an account?";
        toggleAction.innerText = "Register";
        nameGroup.classList.add('hidden');
        nameInput.removeAttribute('required');
    } else {
        pageTitle.innerText = "Create Account";
        submitBtn.innerText = "Register";
        toggleText.innerText = "Already have an account?";
        toggleAction.innerText = "Login";
        nameGroup.classList.remove('hidden');
        nameInput.setAttribute('required', 'true');
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const name = document.getElementById('name').value;

    // Simulate simple validation/storage
    console.log(`Submitted: ${isLogin ? 'Login' : 'Register'}`);
    console.log(`Role: ${currentRole}`);
    console.log(`Email: ${email}`);
    // console.log(`Password: ${password}`); // In a real app we wouldn't log this, but for dev debug:
    if (password.length < 3) console.warn("Weak password");

    // Store dummy user data
    localStorage.setItem('user_role', currentRole);
    localStorage.setItem('user_email', email);
    if (!isLogin) {
        localStorage.setItem('user_name', name);
    }

    // Role-based Redirection
    if (currentRole === 'professor') {
        window.location.href = '../professor/index.html';
    } else {
        window.location.href = '../student/index.html';
    }
});
