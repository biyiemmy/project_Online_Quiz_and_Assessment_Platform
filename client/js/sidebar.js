
const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarBackdrop.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
}

function toggleSidebar() {
    if (window.innerWidth <= 720) {
        const isOpen = sidebar.classList.toggle("open");

        sidebarBackdrop.classList.toggle("active", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        document.body.style.overflow = isOpen ? "hidden" : "";
    } else {
        const isCollapsed = document.body.classList.toggle(
            "sidebar-collapsed"
        );

        menuToggle.setAttribute(
            "aria-expanded",
            String(!isCollapsed)
        );
    }
}

menuToggle.addEventListener("click", toggleSidebar);

sidebarBackdrop.addEventListener("click", closeSidebar);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

window.addEventListener("resize", () => {
    if (window.innerWidth > 720) {
        closeSidebar();
    }
});
