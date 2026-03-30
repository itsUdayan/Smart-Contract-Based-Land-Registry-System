// Land Registry DApp
class LandRegistryApp {
    constructor() {
        this.web3 = null;
        this.contract = null;
        this.userAddress = null;
        this.isLandInspector = false;
        
        this.init();
    }
    
    async init() {
        await this.loadWeb3();
        await this.loadContract();
        await this.loadAccount();
        await this.checkUserRole();
        this.updateUI();
        this.attachEvents();
    }
    
    async loadWeb3() {
        if (window.ethereum) {
            this.web3 = new Web3(window.ethereum);
            await window.ethereum.enable();
        } else if (window.web3) {
            this.web3 = new Web3(window.web3.currentProvider);
        } else {
            alert('Please install MetaMask!');
        }
    }
    
    async loadContract() {
        const contractAddress = 'YOUR_CONTRACT_ADDRESS'; // Update after deployment
        const contractABI = [
            // Add your contract ABI here after compilation
            // This is a simplified version - get full ABI from truffle build
        ];
        
        this.contract = new this.web3.eth.Contract(contractABI, contractAddress);
    }
    
    async loadAccount() {
        const accounts = await this.web3.eth.getAccounts();
        this.userAddress = accounts[0];
        document.getElementById('wallet-address').textContent = 
            `Connected: ${this.userAddress.substring(0, 6)}...${this.userAddress.substring(38)}`;
    }
    
    async checkUserRole() {
        try {
            const landInspector = await this.contract.methods.landInspector().call();
            this.isLandInspector = (this.userAddress.toLowerCase() === landInspector.toLowerCase());
            
            const isRegistered = await this.contract.methods.isUserRegistered(this.userAddress).call();
            if (isRegistered) {
                const isVerified = await this.contract.methods.isUserVerified(this.userAddress).call();
                this.userVerified = isVerified;
            }
        } catch (error) {
            console.error('Error checking user role:', error);
        }
    }
    
    updateUI() {
        const navHome = document.getElementById('nav-home');
        const navRegister = document.getElementById('nav-register');
        const navLogin = document.getElementById('nav-login');
        const navDashboard = document.getElementById('nav-dashboard');
        const navProfile = document.getElementById('nav-profile');
        const navLands = document.getElementById('nav-lands');
        const navAdmin = document.getElementById('nav-admin');
        
        // Show home always
        navHome.style.display = 'block';
        
        // Check if user is registered
        this.contract.methods.isUserRegistered(this.userAddress).call()
            .then(isRegistered => {
                if (isRegistered) {
                    navLogin.style.display = 'none';
                    navRegister.style.display = 'none';
                    navDashboard.style.display = 'block';
                    navProfile.style.display = 'block';
                    navLands.style.display = 'block';
                    
                    if (this.isLandInspector) {
                        navAdmin.style.display = 'block';
                    }
                    
                    // Show dashboard by default
                    this.showDashboard();
                } else {
                    navRegister.style.display = 'block';
                    navLogin.style.display = 'block';
                    navDashboard.style.display = 'none';
                    navProfile.style.display = 'none';
                    navLands.style.display = 'none';
                    navAdmin.style.display = 'none';
                    
                    // Show home page
                    this.showHome();
                }
            })
            .catch(error => {
                console.error('Error checking registration:', error);
                this.showHome();
            });
    }
    
    attachEvents() {
        // Registration form
        document.getElementById('registrationForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.registerUser();
        });
        
        // Add land form
        document.getElementById('addLandForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.addLand();
        });
    }
    
    async registerUser() {
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const phone = document.getElementById('regPhone').value;
        const aadhar = document.getElementById('regAadhar').value;
        
        try {
            await this.contract.methods.registerUser(name, email, phone, aadhar)
                .send({ from: this.userAddress });
            
            alert('Registration successful! Please wait for verification by Land Inspector.');
            $('#registerModal').modal('hide');
            this.updateUI();
        } catch (error) {
            console.error('Registration error:', error);
            alert('Registration failed: ' + error.message);
        }
    }
    
    async addLand() {
        const title = document.getElementById('landTitle').value;
        const description = document.getElementById('landDescription').value;
        const location = document.getElementById('landLocation').value;
        const area = document.getElementById('landArea').value;
        const price = this.web3.utils.toWei(document.getElementById('landPrice').value, 'ether');
        const documentHash = document.getElementById('landDocumentHash').value;
        const imageHash = document.getElementById('landImageHash').value;
        
        try {
            await this.contract.methods.addLand(
                title,
                description,
                location,
                area,
                price,
                documentHash,
                imageHash
            ).send({ from: this.userAddress });
            
            alert('Land added successfully! Waiting for verification.');
            $('#addLandModal').modal('hide');
            this.showDashboard();
        } catch (error) {
            console.error('Add land error:', error);
            alert('Failed to add land: ' + error.message);
        }
    }
    
    async requestLandTransfer(landId) {
        try {
            await this.contract.methods.requestLandTransfer(landId)
                .send({ from: this.userAddress });
            
            alert('Transfer request submitted successfully!');
            this.showAllLands();
        } catch (error) {
            console.error('Request transfer error:', error);
            alert('Failed to request transfer: ' + error.message);
        }
    }
    
    async approveLandRequest(requestId) {
        try {
            await this.contract.methods.approveLandRequest(requestId)
                .send({ from: this.userAddress });
            
            alert('Request approved successfully!');
            this.showDashboard();
        } catch (error) {
            console.error('Approve request error:', error);
            alert('Failed to approve request: ' + error.message);
        }
    }
    
    async completePayment(requestId, price) {
        try {
            await this.contract.methods.completePayment(requestId)
                .send({ 
                    from: this.userAddress,
                    value: price
                });
            
            alert('Payment completed successfully!');
            this.showDashboard();
        } catch (error) {
            console.error('Payment error:', error);
            alert('Failed to complete payment: ' + error.message);
        }
    }
    
    async transferOwnership(requestId) {
        try {
            await this.contract.methods.transferOwnership(requestId)
                .send({ from: this.userAddress });
            
            alert('Ownership transferred successfully!');
            this.showAdminDashboard();
        } catch (error) {
            console.error('Transfer error:', error);
            alert('Failed to transfer ownership: ' + error.message);
        }
    }
    
    async verifyUser(userAddress) {
        try {
            await this.contract.methods.verifyUser(userAddress)
                .send({ from: this.userAddress });
            
            alert('User verified successfully!');
            this.showAdminDashboard();
        } catch (error) {
            console.error('Verify user error:', error);
            alert('Failed to verify user: ' + error.message);
        }
    }
    
    async verifyLand(landId) {
        try {
            await this.contract.methods.verifyLand(landId)
                .send({ from: this.userAddress });
            
            alert('Land verified successfully!');
            this.showAdminDashboard();
        } catch (error) {
            console.error('Verify land error:', error);
            alert('Failed to verify land: ' + error.message);
        }
    }
    
    // UI Display Functions
    showHome() {
        const content = `
            <div class="row">
                <div class="col-md-8 mx-auto">
                    <div class="card">
                        <div class="card-header text-center">
                            <h3>Welcome to Land Registry System</h3>
                        </div>
                        <div class="card-body text-center">
                            <div class="dashboard-icon">
                                <i class="bi bi-house-door"></i>
                            </div>
                            <h4>Secure, Transparent Land Registration</h4>
                            <p class="text-muted">
                                A blockchain-based system for managing land records with 
                                complete transparency and security.
                            </p>
                            <div class="row mt-4">
                                <div class="col-md-4">
                                    <div class="card">
                                        <div class="card-body">
                                            <h5><i class="bi bi-person-plus"></i> Register</h5>
                                            <p>Create your account to start using the system</p>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-4">
                                    <div class="card">
                                        <div class="card-body">
                                            <h5><i class="bi bi-house-add"></i> Add Land</h5>
                                            <p>Sellers can register their lands for sale</p>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-4">
                                    <div class="card">
                                        <div class="card-body">
                                            <h5><i class="bi bi-cart-check"></i> Buy Land</h5>
                                            <p>Buyers can purchase verified lands</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('main-content').innerHTML = content;
    }
    
    async showDashboard() {
        let content = `
            <div class="row">
                <div class="col-md-12">
                    <div class="card">
                        <div class="card-header">
                            <h4>Dashboard</h4>
                        </div>
                        <div class="card-body">
        `;
        
        // Get user info
        const userInfo = await this.contract.methods.getUserProfile(this.userAddress).call();
        
        if (userInfo.isVerified) {
            if (!this.isLandInspector) {
                // Seller/Buyer Dashboard
                content += `
                    <div class="row">
                        <div class="col-md-4">
                            <div class="card text-center">
                                <div class="card-body">
                                    <h5><i class="bi bi-person"></i> Profile</h5>
                                    <p>${userInfo.name}</p>
                                    <span class="status-badge verified">Verified User</span>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="card text-center">
                                <div class="card-body">
                                    <h5><i class="bi bi-house"></i> My Lands</h5>
                                    <p>${userInfo.landCount} Properties</p>
                                    <button class="btn btn-primary btn-sm" onclick="app.showMyLands()">
                                        View Lands
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="card text-center">
                                <div class="card-body">
                                    <h5><i class="bi bi-plus-circle"></i> Add Land</h5>
                                    <p>Register new property</p>
                                    <button class="btn btn-success btn-sm" data-bs-toggle="modal" data-bs-target="#addLandModal">
                                        Add New Land
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="row mt-4">
                        <div class="col-md-12">
                            <h5>Pending Requests</h5>
                `;
                
                // Get pending requests
                const pendingRequests = await this.contract.methods.getPendingRequests().call();
                let requestsHtml = '<div class="table-responsive"><table class="table">';
                
                for (const requestId of pendingRequests) {
                    const request = await this.contract.methods.getTransferRequest(requestId).call();
                    if (request.seller === this.userAddress || request.buyer === this.userAddress) {
                        const land = await this.contract.methods.getLandDetails(request.landId).call();
                        requestsHtml += `
                            <tr>
                                <td>Land: ${land.title}</td>
                                <td>${request.seller === this.userAddress ? 'Seller' : 'Buyer'}</td>
                                <td>Price: ${this.web3.utils.fromWei(request.price, 'ether')} ETH</td>
                                <td>
                        `;
                        
                        if (request.seller === this.userAddress && !request.isApprovedBySeller) {
                            requestsHtml += `
                                <button class="btn btn-sm btn-success" onclick="app.approveLandRequest(${requestId})">
                                    Approve Request
                                </button>
                            `;
                        } else if (request.buyer === this.userAddress && request.isApprovedBySeller && !request.isPaymentCompleted) {
                            requestsHtml += `
                                <button class="btn btn-sm btn-warning" onclick="app.completePayment(${requestId}, '${request.price}')">
                                    Complete Payment
                                </button>
                            `;
                        } else {
                            requestsHtml += `<span class="status-badge pending">Waiting</span>`;
                        }
                        
                        requestsHtml += `</td></tr>`;
                    }
                }
                
                requestsHtml += '</table></div>';
                content += requestsHtml + '</div></div>';
            } else {
                // Land Inspector Dashboard
                content += await this.showAdminDashboardContent();
            }
        } else {
            content += `
                <div class="alert alert-warning">
                    <h5><i class="bi bi-exclamation-triangle"></i> Account Pending Verification</h5>
                    <p>Your account is registered but waiting for verification by the Land Inspector.</p>
                    <p>Please wait while your account is being verified.</p>
                </div>
            `;
        }
        
        content += `</div></div></div></div>`;
        document.getElementById('main-content').innerHTML = content;
    }
    
    async showAdminDashboardContent() {
        let content = `
            <div class="alert alert-info">
                <h5><i class="bi bi-shield-check"></i> Land Inspector Dashboard</h5>
                <p>You have administrator privileges to verify users and lands.</p>
            </div>
            <div class="row">
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-header">
                            <h6>Pending User Verifications</h6>
                        </div>
                        <div class="card-body">
        `;
        
        // Get all users (simplified - in real app, you'd need to track unverified users)
        content += `
                            <p>User verification functionality would be implemented here.</p>
                            <button class="btn btn-sm btn-primary" onclick="app.verifyUser('${this.userAddress}')">
                                Verify Sample User
                            </button>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-header">
                            <h6>Pending Land Verifications</h6>
                        </div>
                        <div class="card-body">
                            <p>Land verification functionality would be implemented here.</p>
                            <button class="btn btn-sm btn-primary" onclick="app.verifyLand(1)">
                                Verify Sample Land
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="row mt-4">
                <div class="col-md-12">
                    <div class="card">
                        <div class="card-header">
                            <h6>Pending Ownership Transfers</h6>
                        </div>
                        <div class="card-body">
        `;
        
        const pendingRequests = await this.contract.methods.getPendingRequests().call();
        
        if (pendingRequests.length > 0) {
            content += '<div class="table-responsive"><table class="table">';
            
            for (const requestId of pendingRequests) {
                const request = await this.contract.methods.getTransferRequest(requestId).call();
                if (request.isApprovedBySeller && request.isPaymentCompleted && !request.isApprovedByLandInspector) {
                    const land = await this.contract.methods.getLandDetails(request.landId).call();
                    content += `
                        <tr>
                            <td>${land.title}</td>
                            <td>From: ${request.seller.substring(0, 10)}...</td>
                            <td>To: ${request.buyer.substring(0, 10)}...</td>
                            <td>${this.web3.utils.fromWei(request.price, 'ether')} ETH</td>
                            <td>
                                <button class="btn btn-sm btn-success" onclick="app.transferOwnership(${requestId})">
                                    Transfer Ownership
                                </button>
                            </td>
                        </tr>
                    `;
                }
            }
            
            content += '</table></div>';
        } else {
            content += '<p>No pending transfers requiring approval.</p>';
        }
        
        content += '</div></div></div></div>';
        return content;
    }
    
    async showAllLands() {
        let content = `
            <div class="row">
                <div class="col-md-12">
                    <div class="card">
                        <div class="card-header d-flex justify-content-between align-items-center">
                            <h4>Available Lands for Sale</h4>
                            <button class="btn btn-primary" onclick="app.showDashboard()">
                                <i class="bi bi-arrow-left"></i> Back to Dashboard
                            </button>
                        </div>
                        <div class="card-body">
                            <div class="row" id="landsContainer">
        `;
        
        try {
            const availableLands = await this.contract.methods.getAvailableLands().call();
            
            if (availableLands.length === 0) {
                content += `
                    <div class="col-12 text-center">
                        <div class="alert alert-info">
                            <i class="bi bi-info-circle"></i> No lands available for sale at the moment.
                        </div>
                    </div>
                `;
            } else {
                for (const landId of availableLands) {
                    const land = await this.contract.methods.getLandDetails(landId).call();
                    
                    content += `
                        <div class="col-md-4">
                            <div class="card land-card">
                                <div class="card-body">
                                    <h5 class="card-title">${land.title}</h5>
                                    <p class="card-text">
                                        <small class="text-muted">
                                            <i class="bi bi-geo-alt"></i> ${land.location}
                                        </small>
                                    </p>
                                    <p>${land.area} sq. meters</p>
                                    <h5 class="text-success">${this.web3.utils.fromWei(land.price, 'ether')} ETH</h5>
                                    <div class="d-flex justify-content-between">
                                        <button class="btn btn-sm btn-info" onclick="app.showLandDetails(${landId})">
                                            View Details
                                        </button>
                                        <button class="btn btn-sm btn-success" onclick="app.requestLandTransfer(${landId})">
                                            Buy Now
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }
            }
        } catch (error) {
            console.error('Error loading lands:', error);
            content += `
                <div class="col-12">
                    <div class="alert alert-danger">
                        Error loading lands: ${error.message}
                    </div>
                </div>
            `;
        }
        
        content += `</div></div></div></div></div>`;
        document.getElementById('main-content').innerHTML = content;
    }
    
    async showLandDetails(landId) {
        const land = await this.contract.methods.getLandDetails(landId).call();
        
        const content = `
            <div class="row">
                <div class="col-md-8">
                    <h4>${land.title}</h4>
                    <p><i class="bi bi-geo-alt"></i> ${land.location}</p>
                    <p>${land.description}</p>
                    
                    <div class="row mt-4">
                        <div class="col-md-6">
                            <div class="card">
                                <div class="card-body">
                                    <h6>Property Details</h6>
                                    <p><strong>Area:</strong> ${land.area} sq. meters</p>
                                    <p><strong>Price:</strong> ${this.web3.utils.fromWei(land.price, 'ether')} ETH</p>
                                    <p><strong>Status:</strong> ${land.isForSale ? 'For Sale' : 'Sold'}</p>
                                    <p><strong>Verification:</strong> ${land.isVerified ? 'Verified' : 'Pending'}</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="card">
                                <div class="card-body">
                                    <h6>Ownership Details</h6>
                                    <p><strong>Current Owner:</strong> ${land.currentOwner.substring(0, 12)}...</p>
                                    ${land.previousOwner !== '0x0000000000000000000000000000000000000000' ? 
                                        `<p><strong>Previous Owner:</strong> ${land.previousOwner.substring(0, 12)}...</p>` : ''}
                                    <p><strong>Registered:</strong> ${new Date(land.registrationDate * 1000).toLocaleDateString()}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    ${land.documentHash ? `
                        <div class="mt-4">
                            <h6>Documents</h6>
                            <p>IPFS Hash: ${land.documentHash}</p>
                            <a href="https://ipfs.io/ipfs/${land.documentHash}" target="_blank" class="btn btn-sm btn-outline-primary">
                                View Documents
                            </a>
                        </div>
                    ` : ''}
                    
                    ${land.imageHash ? `
                        <div class="mt-4">
                            <h6>Images</h6>
                            <img src="https://ipfs.io/ipfs/${land.imageHash}" class="img-fluid rounded" alt="Land Image">
                        </div>
                    ` : ''}
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body">
                            <h5>Purchase This Land</h5>
                            ${land.currentOwner.toLowerCase() !== this.userAddress.toLowerCase() && land.isForSale ? `
                                <button class="btn btn-success w-100 mt-3" onclick="app.requestLandTransfer(${landId})">
                                    Request to Buy
                                </button>
                            ` : `
                                <p class="text-muted">${land.currentOwner.toLowerCase() === this.userAddress.toLowerCase() ? 
                                    'You own this land' : 'This land is not for sale'}</p>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('landDetailsTitle').textContent = land.title;
        document.getElementById('landDetailsContent').innerHTML = content;
        $('#landDetailsModal').modal('show');
    }
    
    async showMyLands() {
        let content = `
            <div class="row">
                <div class="col-md-12">
                    <div class="card">
                        <div class="card-header d-flex justify-content-between align-items-center">
                            <h4>My Lands</h4>
                            <button class="btn btn-primary" onclick="app.showDashboard()">
                                <i class="bi bi-arrow-left"></i> Back to Dashboard
                            </button>
                        </div>
                        <div class="card-body">
                            <div class="row" id="myLandsContainer">
        `;
        
        try {
            const myLands = await this.contract.methods.getUserLands(this.userAddress).call();
            
            if (myLands.length === 0) {
                content += `
                    <div class="col-12 text-center">
                        <div class="alert alert-info">
                            <i class="bi bi-info-circle"></i> You don't own any lands yet.
                        </div>
                    </div>
                `;
            } else {
                for (const landId of myLands) {
                    const land = await this.contract.methods.getLandDetails(landId).call();
                    
                    content += `
                        <div class="col-md-4">
                            <div class="card land-card">
                                <div class="card-body">
                                    <h5 class="card-title">${land.title}</h5>
                                    <p class="card-text">
                                        <small class="text-muted">
                                            <i class="bi bi-geo-alt"></i> ${land.location}
                                        </small>
                                    </p>
                                    <p>${land.area} sq. meters</p>
                                    <h5 class="text-success">${this.web3.utils.fromWei(land.price, 'ether')} ETH</h5>
                                    <div class="d-flex justify-content-between">
                                        <span class="status-badge ${land.isVerified ? 'verified' : 'pending'}">
                                            ${land.isVerified ? 'Verified' : 'Pending'}
                                        </span>
                                        <button class="btn btn-sm btn-info" onclick="app.showLandDetails(${landId})">
                                            View Details
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }
            }
        } catch (error) {
            console.error('Error loading my lands:', error);
            content += `
                <div class="col-12">
                    <div class="alert alert-danger">
                        Error loading lands: ${error.message}
                    </div>
                </div>
            `;
        }
        
        content += `</div></div></div></div></div>`;
        document.getElementById('main-content').innerHTML = content;
    }
    
    showProfile() {
        // Implementation for profile page
        document.getElementById('main-content').innerHTML = `
            <div class="row">
                <div class="col-md-8 mx-auto">
                    <div class="card">
                        <div class="card-header">
                            <h4>My Profile</h4>
                        </div>
                        <div class="card-body">
                            <p>Profile management functionality would be implemented here.</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    showAdminDashboard() {
        this.showDashboard(); // Admin dashboard is shown within main dashboard
    }
    
    showLogin() {
        // Implementation for login page
        this.showHome();
    }
    
    showRegister() {
        $('#registerModal').modal('show');
    }
}

// Initialize the application
let app;
window.addEventListener('load', async () => {
    app = new LandRegistryApp();
    window.app = app; // Make app available globally
});