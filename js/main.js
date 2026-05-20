// локальное хранилище

function getUsers() {
  return JSON.parse(sessionStorage.getItem('cafe_users') || '[]');
}

function saveUsers(users) {
  sessionStorage.setItem('cafe_users', JSON.stringify(users));
}

function getCurrentUser() {
  var id = sessionStorage.getItem('cafe_current_user');
  if (!id) return null;
  return getUsers().find(function (u) { return u.id === id; }) || null;
}

function setCurrentUser(user) {
  sessionStorage.setItem('cafe_current_user', user.id);
}

function updateUser(updatedUser) {
  var users = getUsers();
  var idx = users.findIndex(function (u) { return u.id === updatedUser.id; });
  if (idx !== -1) { users[idx] = updatedUser; saveUsers(users); }
}

function logout() {
  sessionStorage.removeItem('cafe_current_user');
  window.location.href = 'index.html';
}

function getUserBookings(userId) {
  var all = JSON.parse(sessionStorage.getItem('cafe_bookings') || '[]');
  return all.filter(function (b) { return b.userId === userId; });
}

function saveBooking(booking) {
  var all = JSON.parse(sessionStorage.getItem('cafe_bookings') || '[]');
  all.push(booking);
  sessionStorage.setItem('cafe_bookings', JSON.stringify(all));
}

// три полоски

function initBurger() {
  var burger = document.querySelector('.header__burger');
  var menu = document.querySelector('.mobile-menu');
  if (!burger || !menu) return;
  burger.addEventListener('click', function () {
    menu.classList.toggle('mobile-menu--open');
  });
}

// вкладки меню

function initMenuTabs() {
  var tabs = document.querySelectorAll('.menu-tab');
  if (!tabs.length) return;
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('menu-tab--active'); });
      tab.classList.add('menu-tab--active');
      document.querySelectorAll('.menu-section').forEach(function (s) {
        s.style.display = s.dataset.section === tab.dataset.tab ? '' : 'none';
      });
    });
  });
}

// вкладки кабинета

function initAccountTabs() {
  var items = document.querySelectorAll('.account-nav__item[data-section]');
  if (!items.length) return;
  items.forEach(function (item) {
    item.addEventListener('click', function () {
      items.forEach(function (i) { i.classList.remove('account-nav__item--active'); });
      item.classList.add('account-nav__item--active');
      document.querySelectorAll('.account-section').forEach(function (s) {
        s.classList.remove('account-section--active');
      });
      var section = document.getElementById('section-' + item.dataset.section);
      if (section) section.classList.add('account-section--active');
    });
  });
}

// регистрация

function initRegistration() {
  var form = document.getElementById('reg-form');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var valid = true;

    var name = form.querySelector('[name="name"]');
    var email = form.querySelector('[name="email"]');
    var pass = form.querySelector('[name="password"]');
    var pass2 = form.querySelector('[name="password2"]');
    var agree = form.querySelector('[name="agree"]');
    var alert = document.getElementById('reg-alert');

    form.querySelectorAll('.form__input').forEach(function (i) { i.classList.remove('form__input--error'); });
    form.querySelectorAll('.form__error').forEach(function (e) { e.classList.remove('form__error--visible'); });

    function showError(input, msgId) {
      input.classList.add('form__input--error');
      var msg = document.getElementById(msgId);
      if (msg) msg.classList.add('form__error--visible');
      valid = false;
    }

    if (name.value.trim().length < 2) showError(name, 'err-name');
    if (!email.value.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) showError(email, 'err-email');
    if (pass.value.length < 6) showError(pass, 'err-pass');
    if (pass.value !== pass2.value) showError(pass2, 'err-pass2');
    if (!agree.checked) valid = false;

    if (!valid) return;

    var users = getUsers();
    if (users.find(function (u) { return u.email === email.value; })) {
      alert.textContent = 'Пользователь с таким email уже зарегистрирован.';
      alert.className = 'alert alert--error alert--visible';
      return;
    }

    var newUser = {
      id: Date.now().toString(),
      name: name.value.trim(),
      email: email.value,
      password: pass.value
    };
    users.push(newUser);
    saveUsers(users);
    setCurrentUser(newUser);

    alert.textContent = 'Готово! Переходим в кабинет...';
    alert.className = 'alert alert--success alert--visible';
    setTimeout(function () { window.location.href = 'account.html'; }, 1000);
  });
}

// вход

function initLogin() {
  var form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.querySelector('[name="email"]').value;
    var pass = form.querySelector('[name="password"]').value;
    var alert = document.getElementById('login-alert');

    var user = getUsers().find(function (u) { return u.email === email && u.password === pass; });
    if (!user) {
      alert.textContent = 'Неверный email или пароль.';
      alert.className = 'alert alert--error alert--visible';
      return;
    }
    setCurrentUser(user);
    window.location.href = 'account.html';
  });
}

// кабинет

function initAccount() {
  if (!document.querySelector('.account-layout')) return;
  var user = getCurrentUser();
  if (!user) { window.location.href = 'registration.html'; return; }

  document.querySelectorAll('[data-user-name]').forEach(function (el) { el.textContent = user.name; });
  document.querySelectorAll('[data-user-email]').forEach(function (el) { el.textContent = user.email; });

  var profileForm = document.getElementById('profile-form');
  if (profileForm) {
    profileForm.querySelector('[name="name"]').value = user.name;
    profileForm.querySelector('[name="email"]').value = user.email;
    profileForm.addEventListener('submit', function (e) {
      e.preventDefault();
      user.name = profileForm.querySelector('[name="name"]').value.trim();
      user.email = profileForm.querySelector('[name="email"]').value;
      updateUser(user);
      var alert = document.getElementById('profile-alert');
      alert.textContent = 'Сохранено.';
      alert.className = 'alert alert--success alert--visible';
      setTimeout(function () { alert.classList.remove('alert--visible'); }, 2000);
    });
  }

  renderBookings(user.id);
}

function renderBookings(userId) {
  var container = document.getElementById('bookings-list');
  if (!container) return;
  var bookings = getUserBookings(userId);
  if (!bookings.length) {
    container.innerHTML = '<p style="color:var(--color-text-muted);font-size:14px;">Бронирований пока нет.</p>';
    return;
  }
  container.innerHTML = bookings.map(function (b) {
    return '<div class="booking-row">' +
      '<div><div class="booking-row__label">Дата</div><div class="booking-row__value">' + b.date + '</div></div>' +
      '<div><div class="booking-row__label">Время</div><div class="booking-row__value">' + b.time + '</div></div>' +
      '<div><div class="booking-row__label">Гостей</div><div class="booking-row__value">' + b.guests + '</div></div>' +
      '<div class="booking-row__status">Подтверждено</div>' +
      '</div>';
  }).join('');
}

// форма бронирования

function initBookingForm() {
  var form = document.getElementById('booking-form');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var alert = document.getElementById('booking-alert');
    var date = form.querySelector('[name="date"]').value;
    var time = form.querySelector('[name="time"]').value;
    var guests = form.querySelector('[name="guests"]').value;
    var name = form.querySelector('[name="name"]').value.trim();
    var phone = form.querySelector('[name="phone"]').value.trim();

    if (!date || !time || !guests || !name || !phone) {
      alert.textContent = 'Заполните все обязательные поля.';
      alert.className = 'alert alert--error alert--visible';
      return;
    }

    var user = getCurrentUser();
    saveBooking({
      id: Date.now().toString(),
      userId: user ? user.id : 'guest',
      date: date,
      time: time,
      guests: guests,
      name: name,
      phone: phone
    });

    alert.textContent = 'Столик забронирован. Ждём вас!';
    alert.className = 'alert alert--success alert--visible';
    form.reset();
  });
}

// кнопки выхода

function initLogout() {
  document.querySelectorAll('[data-action="logout"]').forEach(function (btn) {
    btn.addEventListener('click', logout);
  });
}

// запуск

document.addEventListener('DOMContentLoaded', function () {
  initBurger();
  initMenuTabs();
  initAccountTabs();
  initRegistration();
  initLogin();
  initAccount();
  initBookingForm();
  initLogout();
});

// куки

function initCookie() {
  var banner = document.getElementById('cookie-banner');
  if (!banner) return;
  if (sessionStorage.getItem('cafe_cookie_accepted')) {
    banner.classList.add('cookie--hidden');
    return;
  }
  var btn = document.getElementById('cookie-accept');
  if (!btn) return;
  btn.addEventListener('click', function () {
    sessionStorage.setItem('cafe_cookie_accepted', '1');
    banner.classList.add('cookie--hidden');
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initCookie();
});
