(() => {
    "use strict";

    const resources = {
        feedback: {
            endpoint: "/api/v2/feedback?page=1&per_page=20",
            collectionEndpoint: "/api/v2/feedback",
            itemKey: "items",
        },
        products: {
            endpoint: "/api/v1/products",
            collectionEndpoint: "/api/v1/products",
        },
        orders: {
            endpoint: "/api/v1/orders",
            collectionEndpoint: "/api/v1/orders",
        },
    };

    const resourceSelect = document.getElementById("resource");
    const addForm = document.getElementById("addForm");
    const reloadButton = document.getElementById("reloadButton");

    function getSelectedResource() {
        return resourceSelect?.value || "feedback";
    }

    function getPayload(form, resource) {
        const activeFields = form.querySelector(`[data-resource-fields="${resource}"]`);
        if (!activeFields) return {};

        const payload = {};
        for (const [key, value] of new FormData(form)) {
            const field = form.elements.namedItem(key);
            if (field instanceof HTMLInputElement && field.type === "number") {
                if (value !== "") payload[key] = Number(value);
            } else {
                payload[key] = String(value).trim();
            }
        }
        return payload;
    }

    function validatePayload(payload, resource) {
        const errors = [];
        const requiredByResource = {
            feedback: ["name", "email", "message"],
            products: ["weapon", "skin", "quality", "price"],
            orders: ["product_id", "quantity", "customer_name", "customer_email"],
        };

        for (const key of requiredByResource[resource] || []) {
            if (payload[key] == null || String(payload[key]).trim() === "") {
                errors.push(`Заповніть поле «${key}».`);
            }
        }

        if (resource === "feedback" && payload.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) {
            errors.push("Вкажіть коректну email-адресу.");
        }
        if (resource === "orders" && payload.customer_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.customer_email)) {
            errors.push("Вкажіть коректну email-адресу покупця.");
        }
        if (resource === "products" && (!Number.isFinite(payload.price) || payload.price < 0)) {
            errors.push("Ціна має бути числом не менше 0.");
        }
        if (resource === "orders") {
            if (!Number.isInteger(payload.product_id) || payload.product_id < 1) errors.push("ID товару має бути додатним цілим числом.");
            if (!Number.isInteger(payload.quantity) || payload.quantity < 1) errors.push("Кількість має бути додатним цілим числом.");
        }

        return errors;
    }

    async function getErrorText(response) {
        let body = null;
        try {
            body = await response.json();
        } catch (_error) {
            // A proxy or server may return a non-JSON error page.
        }

        const messages = [];
        if (body && typeof body.error === "string") messages.push(body.error);
        if (body?.details && typeof body.details === "object") {
            for (const detail of Object.values(body.details)) {
                if (typeof detail === "string" && detail && !messages.includes(detail)) messages.push(detail);
            }
        }

        if (messages.length) return messages.join(" ");
        return `Запит не виконано (HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ""}).`;
    }

    function showNetworkError(error) {
        const detail = error instanceof TypeError ? "Failed to fetch" : (error?.message || "невідома помилка");
        window.showMessage(`Не вдалося з’єднатися із сервером (${detail}). Переконайтеся, що Flask запущений.`, "error");
    }

    async function loadData() {
        const resource = getSelectedResource();
        const config = resources[resource];
        if (!config) {
            window.showMessage("Оберіть відомий ресурс.", "error");
            return;
        }

        window.showLoading(true);
        if (reloadButton) reloadButton.disabled = true;
        try {
            const response = await fetch(config.endpoint, {
                method: "GET",
                headers: { Accept: "application/json" },
            });
            if (!response.ok) {
                window.showMessage(await getErrorText(response), "error");
                return;
            }

            const data = await response.json();
            const items = config.itemKey ? data?.[config.itemKey] : data;
            window.displayData(items);
        } catch (error) {
            showNetworkError(error);
        } finally {
            window.showLoading(false);
            if (reloadButton) reloadButton.disabled = false;
        }
    }

    async function addItem() {
        if (!addForm) return;
        const resource = getSelectedResource();
        const config = resources[resource];
        if (!config) {
            window.showMessage("Оберіть відомий ресурс.", "error");
            return;
        }

        const payload = getPayload(addForm, resource);
        const validationErrors = validatePayload(payload, resource);
        if (validationErrors.length) {
            window.showMessage(validationErrors.join(" "), "error");
            return;
        }

        window.showLoading(true);
        const submitButton = addForm.querySelector('[type="submit"]');
        if (submitButton) submitButton.disabled = true;
        try {
            const response = await fetch(config.collectionEndpoint, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                window.showMessage(await getErrorText(response), "error");
                return;
            }

            const created = response.status === 204 ? null : await response.json().catch(() => null);
            const suffix = created?.id ? ` (ID: ${created.id})` : "";
            window.showMessage(`Запис успішно додано${suffix}.`, "success");
            addForm.reset();
            await loadData();
        } catch (error) {
            showNetworkError(error);
        } finally {
            window.showLoading(false);
            if (submitButton) submitButton.disabled = false;
        }
    }

    if (resourceSelect) resourceSelect.addEventListener("change", loadData);
    if (reloadButton) reloadButton.addEventListener("click", loadData);
    if (addForm) {
        addForm.addEventListener("submit", (event) => {
            event.preventDefault();
            if (!addForm.reportValidity()) return;
            void addItem();
        });
    }

    window.loadData = loadData;
    window.addItem = addItem;
    window.getErrorText = getErrorText;
    void loadData();
})();
