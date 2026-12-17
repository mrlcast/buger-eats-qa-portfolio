const themeToggle = document.querySelector('.theme-toggle');
const root = document.documentElement;

themeToggle.addEventListener('click', () => {
  const isLight = root.dataset.theme !== 'light';
  root.dataset.theme = isLight ? 'light' : 'dark';
  themeToggle.setAttribute('aria-pressed', String(isLight));
  themeToggle.setAttribute(
    'aria-label',
    isLight ? 'Switch to dark theme' : 'Switch to light theme'
  );
  themeToggle.querySelector('.theme-label').textContent = isLight ? 'Light' : 'Dark';
});

const profilePhoto = document.querySelector('.profile-photo');
profilePhoto.addEventListener('load', () => {
  profilePhoto.parentElement.classList.add('has-photo');
});
profilePhoto.addEventListener('error', () => {
  profilePhoto.remove();
});
if (profilePhoto.complete && profilePhoto.naturalWidth > 0) {
  profilePhoto.parentElement.classList.add('has-photo');
}

document.querySelectorAll('.experience-mark img').forEach((logo) => {
  logo.addEventListener('error', () => {
    const card = logo.closest('.experience-card');
    const fallback = document.createElement('span');
    fallback.className = 'experience-logo-fallback';
    fallback.textContent = card.querySelector('.experience-company').innerText;
    logo.replaceWith(fallback);
    card.classList.add('logo-fallback');
  });
});

const certificateCatalog = window.certificateCatalog;
if (!Array.isArray(certificateCatalog)) {
  throw new Error('Certificate catalog failed to load.');
}

const certificateGrid = document.querySelector('#certificate-grid');
const certificateFilters = document.querySelector('.certificate-filters');
const certificateSearch = document.querySelector('#certificate-search');
const certificateCount = document.querySelector('#certificate-count');
const certificatePageIndicator = document.querySelector('#certificate-page-indicator');
const certificatePrevious = document.querySelector('#certificate-previous');
const certificateNext = document.querySelector('#certificate-next');
const certificateDialog = document.querySelector('#certificate-dialog');
const certificateDialogTitle = document.querySelector('#certificate-dialog-title');
const certificatePreview = document.querySelector('#certificate-preview');
const certificateOpen = document.querySelector('#certificate-open');
const certificateDownload = document.querySelector('#certificate-download');
const certificateCategories = [...new Set(certificateCatalog.map(({ category }) => category))];
let activeCertificateCategory = '';
let currentCertificatePage = 0;
const certificatesPerPage = 3;

function createCertificateFilter(category, label) {
  const button = document.createElement('button');
  button.className = 'certificate-filter';
  button.type = 'button';
  button.dataset.category = category;
  button.textContent = label;
  button.setAttribute('aria-pressed', String(category === activeCertificateCategory));
  button.addEventListener('click', () => {
    activeCertificateCategory = category;
    currentCertificatePage = 0;
    certificateFilters.querySelectorAll('.certificate-filter').forEach((filter) => {
      filter.setAttribute('aria-pressed', String(filter.dataset.category === category));
    });
    renderCertificates();
  });
  return button;
}

function normalizeCertificateText(value) {
  return value
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function openCertificate(certificate) {
  const isPdf = certificate.src.toLowerCase().endsWith('.pdf');
  certificateDialogTitle.textContent = certificate.title;
  certificateOpen.href = certificate.src;
  certificateDownload.href = certificate.src;

  if (isPdf) {
    const frame = document.createElement('iframe');
    frame.className = 'certificate-pdf-frame';
    frame.title = `PDF preview: ${certificate.title}`;
    frame.src = certificate.src;
    certificatePreview.replaceChildren(frame);
  } else {
    const image = document.createElement('img');
    image.src = certificate.src;
    image.alt = certificate.title;
    certificatePreview.replaceChildren(image);
  }

  certificateDialog.showModal();
}

function createCertificateCard(certificate) {
  const fileType = certificate.src.split('.').pop().toUpperCase();
  const card = document.createElement('article');
  card.className = 'certificate-card';

  const content = document.createElement('div');
  content.className = 'certificate-card-content';
  const metadata = document.createElement('div');
  metadata.className = 'certificate-card-meta';
  const category = document.createElement('span');
  category.className = 'certificate-category';
  category.textContent = certificate.category;
  const type = document.createElement('span');
  type.className = 'certificate-file-type';
  type.textContent = fileType;
  metadata.append(category, type);

  const title = document.createElement('h3');
  title.className = 'certificate-card-title';
  title.textContent = certificate.title;

  const actions = document.createElement('div');
  actions.className = 'certificate-card-actions';
  const previewAction = document.createElement('button');
  previewAction.className = 'certificate-view-action';
  previewAction.type = 'button';
  previewAction.textContent = 'Preview';
  previewAction.addEventListener('click', () => openCertificate(certificate));
  const downloadAction = document.createElement('a');
  downloadAction.className = 'certificate-download-action';
  downloadAction.href = certificate.src;
  downloadAction.download = '';
  downloadAction.textContent = 'Download';
  actions.append(previewAction, downloadAction);

  content.append(metadata, title, actions);
  card.append(content);
  return card;
}

function renderCertificates() {
  const query = normalizeCertificateText(certificateSearch.value.trim());
  const filteredCertificates = certificateCatalog.filter((certificate) => {
    const matchesCategory =
      !activeCertificateCategory || certificate.category === activeCertificateCategory;
    const matchesQuery =
      !query ||
      normalizeCertificateText(`${certificate.title} ${certificate.category}`).includes(query);
    return matchesCategory && matchesQuery;
  });

  const pageCount = Math.ceil(filteredCertificates.length / certificatesPerPage);
  currentCertificatePage = Math.min(currentCertificatePage, Math.max(pageCount - 1, 0));
  const pages = [];

  for (let start = 0; start < filteredCertificates.length; start += certificatesPerPage) {
    const pageIndex = start / certificatesPerPage;
    const page = document.createElement('div');
    page.className = 'certificate-carousel-page';
    page.setAttribute(
      'aria-label',
      `Certificates ${start + 1} to ${Math.min(start + certificatesPerPage, filteredCertificates.length)}`
    );
    page.setAttribute('aria-hidden', String(pageIndex !== currentCertificatePage));
    page.inert = pageIndex !== currentCertificatePage;
    page.append(...filteredCertificates.slice(start, start + certificatesPerPage).map(createCertificateCard));
    pages.push(page);
  }

  if (filteredCertificates.length === 0) {
    const page = document.createElement('div');
    page.className = 'certificate-carousel-page';
    page.setAttribute('aria-label', 'No certificates found');
    const emptyState = document.createElement('p');
    emptyState.className = 'certificate-empty-state';
    emptyState.textContent = 'No certificates match your search.';
    page.append(emptyState);
    pages.push(page);
  }

  certificateGrid.replaceChildren(...pages);
  certificateGrid.style.transform = `translateX(-${currentCertificatePage * 100}%)`;
  certificateCount.textContent = filteredCertificates.length
    ? `Showing ${currentCertificatePage * certificatesPerPage + 1}–${Math.min(
        (currentCertificatePage + 1) * certificatesPerPage,
        filteredCertificates.length
      )} of ${filteredCertificates.length} certificates`
    : `Showing 0 of ${certificateCatalog.length} certificates`;
  certificatePageIndicator.textContent = `${pageCount ? currentCertificatePage + 1 : 0} / ${pageCount}`;
  certificatePrevious.disabled = currentCertificatePage === 0;
  certificateNext.disabled = pageCount === 0 || currentCertificatePage === pageCount - 1;
}

certificatePrevious.addEventListener('click', () => {
  currentCertificatePage -= 1;
  renderCertificates();
});
certificateNext.addEventListener('click', () => {
  currentCertificatePage += 1;
  renderCertificates();
});
certificateFilters.append(
  createCertificateFilter('', 'All'),
  ...certificateCategories.map((category) => createCertificateFilter(category, category))
);
certificateSearch.addEventListener('input', () => {
  currentCertificatePage = 0;
  renderCertificates();
});
document.querySelectorAll('.education-diploma-preview').forEach((button) => {
  button.addEventListener('click', () => {
    openCertificate({
      title: button.dataset.certificateTitle,
      src: button.dataset.certificateSrc
    });
  });
});
document.querySelector('.certificate-dialog-close').addEventListener('click', () => {
  certificateDialog.close();
});
certificateDialog.addEventListener('click', (event) => {
  if (event.target === certificateDialog) certificateDialog.close();
});
certificateDialog.addEventListener('close', () => certificatePreview.replaceChildren());
renderCertificates();
