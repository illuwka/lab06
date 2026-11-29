(() => {
    "use strict";

    const messageTypes = new Set(["success", "error", "info"]);
    const fieldLabels = {
        id: "ID",
        weapon: "Зброя",
        skin: "Скін",
        quality: "Стан",
        price: "Ціна",
        stock: "У наявності",
        image_url: "Зображення",
        category_id: "ID категорії",
        category_name: "Категорія",
        product_id: "ID товару",
        product_name: "Товар",
        quantity: "Кількість",
        customer_name: "Покупець",
        customer_email: "Email покупця",
        promo_code: "Промокод",
        discount_amount: "Знижка",
        total_price: "Сума",
        status: "Статус",
        created_at: "Створено",
        name: "Ім’я",
        email: "Email",
        message: "Повідомлення",
    };

    function textElement(tagName, value, className) {
        const element = document.createElement(tagName);
        if (className) element.className = className;
        element.textContent = value == null ? "—" : String(value);
        return element;
    }

    function getItems(data) {
        if (Array.isArray(data)) return data;
        if (data && typeof data === "object") {
            for (const key of ["items", "results", "data"]) {
                if (Array.isArray(data[key])) return data[key];
            }
            return [data];
        }
        return [];
    }

    function getDisplayValue(value) {
        if (value == null || value === "") return "—";
        if (Array.isArray(value)) return value.map(getDisplayValue).join(", ");
        if (typeof value === "object") return JSON.stringify(value);
        return String(value);
    }

    function getTitle(item) {
        if (item.weapon || item.skin) return [item.weapon, item.skin].filter(Boolean).join(" | ");
        return item.product_name || item.name || item.customer_name || item.category_name || (item.id ? `Запис #${item.id}` : "Запис API");
    }

    function getSafeImageUrl(value) {
        if (typeof value !== "string" || !value.trim()) return null;
        try {
            const url = new URL(value, document.baseURI);
            return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
        } catch (_error) {
            return null;
        }
    }

    function createDetails(item) {
        const details = document.createElement("dl");
        details.className = "api-result-details mt-4 border-t border-slate-100 pt-4";

        Object.entries(item).forEach(([key, value]) => {
            if (key === "image_url" || value == null || value === "") return;
            const label = textElement("dt", fieldLabels[key] || key.replaceAll("_", " "));
            const detail = textElement("dd", getDisplayValue(value));
            details.append(label, detail);
        });

        return details;
    }

    function createCard(item) {
        const listItem = document.createElement("li");
        const article = document.createElement("article");
        article.className = "api-result-card";

        const imageUrl = getSafeImageUrl(item.image_url);
        if (imageUrl) {
            const image = document.createElement("img");
            image.className = "api-result-image";
            image.src = imageUrl;
            image.alt = getTitle(item);
            image.loading = "lazy";
            image.referrerPolicy = "no-referrer";
            image.addEventListener("error", () => image.remove(), { once: true });
            article.append(image);
        }

        const content = document.createElement("div");
        content.className = "p-4";

        const heading = textElement("h3", getTitle(item), "break-words text-base font-bold text-slate-950");
        content.append(heading);

        if (item.message) {
            content.append(textElement("p", item.message, "mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600"));
        }

        content.append(createDetails(item));
        article.append(content);
        listItem.append(article);
        return listItem;
    }

    function setResourceFields(resource) {
        document.querySelectorAll("[data-resource-fields]").forEach((fieldset) => {
            const isActive = fieldset.dataset.resourceFields === resource;
            fieldset.disabled = !isActive;
            fieldset.classList.toggle("hidden", !isActive);
        });
    }

    function showLoading(isLoading = true) {
        const loading = document.getElementById("loading");
        const dataRegion = document.getElementById("dataRegion");
        if (!loading) return;

        const active = Boolean(isLoading);
        loading.classList.toggle("hidden", !active);
        loading.classList.toggle("flex", active);
        loading.setAttribute("aria-hidden", String(!active));
        if (dataRegion) dataRegion.setAttribute("aria-busy", String(active));
    }

    function showMessage(message, type = "success") {
        const target = document.getElementById("message");
        if (!target) return;

        const normalizedType = typeof type === "boolean" ? (type ? "success" : "error") : type;
        const safeType = messageTypes.has(normalizedType) ? normalizedType : "info";
        target.textContent = message == null ? "" : String(message);
        target.dataset.type = safeType;
        target.setAttribute("role", safeType === "error" ? "alert" : "status");
        target.setAttribute("aria-live", safeType === "error" ? "assertive" : "polite");
        target.classList.remove("hidden");
    }

    function displayData(data) {
        const list = document.getElementById("dataList");
        if (!list) return;

        const items = getItems(data);
        list.replaceChildren();
        if (items.length === 0) {
            const emptyState = document.createElement("li");
            emptyState.className = "api-empty-state sm:col-span-2";
            emptyState.append(
                textElement("span", "◇", "mb-2 block text-2xl"),
                textElement("span", "За цим запитом поки немає записів.")
            );
            list.append(emptyState);
            return;
        }

        const fragment = document.createDocumentFragment();
        items.forEach((item) => {
            if (item && typeof item === "object") fragment.append(createCard(item));
            else fragment.append(createCard({ value: item }));
        });
        list.append(fragment);
    }

    window.showLoading = showLoading;
    window.showMessage = showMessage;
    window.displayData = displayData;
    window.setResourceFields = setResourceFields;

    const resourceSelect = document.getElementById("resource");
    if (resourceSelect) {
        setResourceFields(resourceSelect.value);
        resourceSelect.addEventListener("change", () => setResourceFields(resourceSelect.value));
    }
})();
