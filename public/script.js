
const destinationList =
    document.getElementById("destinationList");

const packageList =
    document.getElementById("packageList");

const searchInput =
    document.getElementById("searchInput");

const enquiryForm =
    document.getElementById("enquiryForm");

const formMessage =
    document.getElementById("formMessage");

let destinations = [];

// Display destinations
function displayDestinations(items) {
    destinationList.innerHTML = "";

    if (items.length === 0) {
        destinationList.textContent = "No destinations found.";
        return;
    }

    items.forEach(place => {
        const card = document.createElement("div");
        card.className = "card";

        const image = document.createElement("img");
        image.src = place.image;
        image.alt = place.name;

        const content = document.createElement("div");
        content.className = "card-content";

        const heading = document.createElement("h3");
        heading.textContent = place.name;

        const description = document.createElement("p");
        description.textContent = place.description;

        content.append(heading, description);
        card.append(image, content);
        destinationList.appendChild(card);
    });
}

// Get destinations from backend
async function loadDestinations() {
    try {
        const response = await fetch("/api/destinations");

        if (!response.ok) {
            throw new Error("Could not load destinations");
        }

        destinations = await response.json();
        displayDestinations(destinations);

    } catch (error) {
        destinationList.textContent = error.message;
    }
}

// Search destinations
searchInput.addEventListener("input", function () {
    const searchText = searchInput.value.toLowerCase();

    const filtered = destinations.filter(place =>
        place.name.toLowerCase().includes(searchText) ||
        place.region.toLowerCase().includes(searchText) ||
        place.description.toLowerCase().includes(searchText)
    );

    displayDestinations(filtered);
});

// Display packages
async function loadPackages() {
    try {
        const response = await fetch("/api/packages");

        if (!response.ok) {
            throw new Error("Could not load packages");
        }

        const packages = await response.json();

        packageList.innerHTML = "";

        packages.forEach(item => {
            const card = document.createElement("div");
            card.className = "card";

            const image = document.createElement("img");
            image.src = item.image;
            image.alt = item.name;

            const content = document.createElement("div");
            content.className = "card-content";

            const heading = document.createElement("h3");
            heading.textContent = item.name;

            const duration = document.createElement("p");
            duration.textContent = "Duration: " + item.duration;

            const price = document.createElement("p");
            price.textContent = "Price: ₹" + item.price;

            content.append(heading, duration, price);
            card.append(image, content);
            packageList.appendChild(card);
        });

    } catch (error) {
        packageList.textContent = error.message;
    }
}

// Submit enquiry
enquiryForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const enquiry = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        destination: document.getElementById("destination").value.trim(),
        message: document.getElementById("message").value.trim()
    };

    try {
        formMessage.textContent = "Submitting...";

        const response = await fetch("/api/enquiries", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(enquiry)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Submission failed");
        }

        formMessage.textContent = "Enquiry submitted successfully!";
        enquiryForm.reset();

    } catch (error) {
        formMessage.textContent = error.message;
    }
});

// Start the application features
loadDestinations();
loadPackages();
