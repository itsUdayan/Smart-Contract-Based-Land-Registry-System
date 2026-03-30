const LandRegistry = artifacts.require("LandRegistry");

contract("LandRegistry", (accounts) => {
    let landRegistry;
    const landInspector = accounts[0];
    const seller = accounts[1];
    const buyer = accounts[2];
    
    beforeEach(async () => {
        landRegistry = await LandRegistry.new();
    });
    
    it("should register land inspector as verified user", async () => {
        const inspector = await landRegistry.users(landInspector);
        assert.equal(inspector.isVerified, true, "Land inspector should be verified");
        assert.equal(inspector.isRegistered, true, "Land inspector should be registered");
    });
    
    it("should register a new user", async () => {
        await landRegistry.registerUser(
            "John Doe",
            "john@example.com",
            "1234567890",
            "123456789012",
            { from: seller }
        );
        
        const user = await landRegistry.users(seller);
        assert.equal(user.name, "John Doe", "User name should match");
        assert.equal(user.isRegistered, true, "User should be registered");
        assert.equal(user.isVerified, false, "User should not be verified initially");
    });
    
    it("should verify a user", async () => {
        await landRegistry.registerUser(
            "John Doe",
            "john@example.com",
            "1234567890",
            "123456789012",
            { from: seller }
        );
        
        await landRegistry.verifyUser(seller, { from: landInspector });
        
        const user = await landRegistry.users(seller);
        assert.equal(user.isVerified, true, "User should be verified");
    });
    
    it("should add a new land", async () => {
        // First register and verify seller
        await landRegistry.registerUser(
            "John Doe",
            "john@example.com",
            "1234567890",
            "123456789012",
            { from: seller }
        );
        
        await landRegistry.verifyUser(seller, { from: landInspector });
        
        // Add land
        await landRegistry.addLand(
            "Beautiful Villa",
            "A beautiful villa with garden",
            "New York",
            1000,
            web3.utils.toWei("10", "ether"),
            "QmDocumentHash123",
            "QmImageHash456",
            { from: seller }
        );
        
        const land = await landRegistry.lands(1);
        assert.equal(land.title, "Beautiful Villa", "Land title should match");
        assert.equal(land.currentOwner, seller, "Land owner should be seller");
        assert.equal(land.isVerified, false, "Land should not be verified initially");
    });
    
    it("should request land transfer", async () => {
        // Setup: Register and verify users
        await landRegistry.registerUser("Seller", "seller@example.com", "1111111111", "111111111111", { from: seller });
        await landRegistry.registerUser("Buyer", "buyer@example.com", "2222222222", "222222222222", { from: buyer });
        
        await landRegistry.verifyUser(seller, { from: landInspector });
        await landRegistry.verifyUser(buyer, { from: landInspector });
        
        // Add and verify land
        await landRegistry.addLand(
            "Test Land",
            "Test Description",
            "Test Location",
            500,
            web3.utils.toWei("5", "ether"),
            "QmTestDoc",
            "QmTestImg",
            { from: seller }
        );
        
        await landRegistry.verifyLand(1, { from: landInspector });
        
        // Request transfer
        await landRegistry.requestLandTransfer(1, { from: buyer });
        
        const request = await landRegistry.landTransferRequests(1);
        assert.equal(request.landId, 1, "Request land ID should match");
        assert.equal(request.buyer, buyer, "Buyer should match");
        assert.equal(request.isApprovedBySeller, false, "Request should not be approved initially");
    });
    
    it("should complete land transfer process", async () => {
        // Setup
        await landRegistry.registerUser("Seller", "seller@example.com", "1111111111", "111111111111", { from: seller });
        await landRegistry.registerUser("Buyer", "buyer@example.com", "2222222222", "222222222222", { from: buyer });
        
        await landRegistry.verifyUser(seller, { from: landInspector });
        await landRegistry.verifyUser(buyer, { from: landInspector });
        
        await landRegistry.addLand(
            "Test Land",
            "Test Description",
            "Test Location",
            500,
            web3.utils.toWei("5", "ether"),
            "QmTestDoc",
            "QmTestImg",
            { from: seller }
        );
        
        await landRegistry.verifyLand(1, { from: landInspector });
        
        // Request transfer
        await landRegistry.requestLandTransfer(1, { from: buyer });
        
        // Approve by seller
        await landRegistry.approveLandRequest(1, { from: seller });
        
        // Complete payment
        await landRegistry.completePayment(1, {
            from: buyer,
            value: web3.utils.toWei("5", "ether")
        });
        
        // Transfer ownership
        await landRegistry.transferOwnership(1, { from: landInspector });
        
        const land = await landRegistry.lands(1);
        const request = await landRegistry.landTransferRequests(1);
        
        assert.equal(land.currentOwner, buyer, "Land should be transferred to buyer");
        assert.equal(land.isForSale, false, "Land should not be for sale after transfer");
        assert.equal(request.isCompleted, true, "Request should be completed");
    });
});