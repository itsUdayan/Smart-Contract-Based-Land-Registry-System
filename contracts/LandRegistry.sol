// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract LandRegistry {
    // Structs
    struct User {
        string name;
        string email;
        string phone;
        string aadharNumber; // Government ID
        address walletAddress;
        bool isVerified;
        bool isRegistered;
        uint256 registrationDate;
    }
    
    struct Land {
        uint256 landId;
        string title;
        string description;
        string location;
        uint256 area; // in square meters
        uint256 price;
        address payable currentOwner;
        address previousOwner;
        bool isVerified;
        bool isForSale;
        string documentHash; // IPFS hash for documents
        string imageHash; // IPFS hash for images
        uint256 registrationDate;
        uint256[] ownershipHistory;
    }
    
    struct LandTransferRequest {
        uint256 requestId;
        uint256 landId;
        address seller;
        address buyer;
        uint256 price;
        bool isApprovedBySeller;
        bool isApprovedByLandInspector;
        bool isPaymentCompleted;
        bool isCompleted;
        uint256 requestDate;
    }
    
    // State Variables
    address public landInspector;
    uint256 public landCounter;
    uint256 public userCounter;
    uint256 public requestCounter;
    
    // Mappings
    mapping(address => User) public users;
    mapping(uint256 => Land) public lands;
    mapping(uint256 => LandTransferRequest) public landTransferRequests;
    mapping(address => uint256[]) public userLands; // Lands owned by user
    mapping(address => uint256[]) public userRequests; // Requests made by user
    
    // Events
    event UserRegistered(address indexed userAddress, string name, uint256 timestamp);
    event UserVerified(address indexed userAddress, uint256 timestamp);
    event LandAdded(uint256 indexed landId, address indexed owner, uint256 timestamp);
    event LandVerified(uint256 indexed landId, uint256 timestamp);
    event LandTransferRequested(uint256 indexed requestId, uint256 indexed landId, address indexed buyer, uint256 timestamp);
    event LandTransferApproved(uint256 indexed requestId, uint256 timestamp);
    event PaymentCompleted(uint256 indexed requestId, uint256 timestamp);
    event OwnershipTransferred(uint256 indexed landId, address indexed from, address indexed to, uint256 timestamp);
    
    // Modifiers
    modifier onlyLandInspector() {
        require(msg.sender == landInspector, "Only land inspector can perform this action");
        _;
    }
    
    modifier onlyRegisteredUser() {
        require(users[msg.sender].isRegistered, "User not registered");
        _;
    }
    
    modifier onlyVerifiedUser() {
        require(users[msg.sender].isVerified, "User not verified by land inspector");
        _;
    }
    
    modifier onlyLandOwner(uint256 _landId) {
        require(lands[_landId].currentOwner == msg.sender, "Not the land owner");
        _;
    }
    
    // Constructor
    constructor() {
        landInspector = msg.sender;
        
        // Register land inspector as a verified user
        users[msg.sender] = User({
            name: "Land Inspector",
            email: "inspector@landregistry.gov",
            phone: "0000000000",
            aadharNumber: "INSPECTOR001",
            walletAddress: msg.sender,
            isVerified: true,
            isRegistered: true,
            registrationDate: block.timestamp
        });
        userCounter++;
    }
    
    // User Registration Functions
    function registerUser(
        string memory _name,
        string memory _email,
        string memory _phone,
        string memory _aadharNumber
    ) external {
        require(!users[msg.sender].isRegistered, "User already registered");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(bytes(_aadharNumber).length > 0, "Aadhar number cannot be empty");
        
        users[msg.sender] = User({
            name: _name,
            email: _email,
            phone: _phone,
            aadharNumber: _aadharNumber,
            walletAddress: msg.sender,
            isVerified: false,
            isRegistered: true,
            registrationDate: block.timestamp
        });
        userCounter++;
        
        emit UserRegistered(msg.sender, _name, block.timestamp);
    }
    
    function updateUserProfile(
        string memory _name,
        string memory _email,
        string memory _phone
    ) external onlyRegisteredUser {
        require(bytes(_name).length > 0, "Name cannot be empty");
        
        User storage user = users[msg.sender];
        user.name = _name;
        user.email = _email;
        user.phone = _phone;
    }
    
    function verifyUser(address _userAddress) external onlyLandInspector {
        require(users[_userAddress].isRegistered, "User not registered");
        require(!users[_userAddress].isVerified, "User already verified");
        
        users[_userAddress].isVerified = true;
        
        emit UserVerified(_userAddress, block.timestamp);
    }
    
    // Land Management Functions
    function addLand(
        string memory _title,
        string memory _description,
        string memory _location,
        uint256 _area,
        uint256 _price,
        string memory _documentHash,
        string memory _imageHash
    ) external onlyVerifiedUser {
        require(_area > 0, "Area must be greater than 0");
        require(_price > 0, "Price must be greater than 0");
        require(bytes(_documentHash).length > 0, "Document hash required");
        
        landCounter++;
        
        lands[landCounter] = Land({
            landId: landCounter,
            title: _title,
            description: _description,
            location: _location,
            area: _area,
            price: _price,
            currentOwner: payable(msg.sender),
            previousOwner: address(0),
            isVerified: false,
            isForSale: true,
            documentHash: _documentHash,
            imageHash: _imageHash,
            registrationDate: block.timestamp,
            ownershipHistory: new uint256[](0)
        });
        
        userLands[msg.sender].push(landCounter);
        
        emit LandAdded(landCounter, msg.sender, block.timestamp);
    }
    
    function verifyLand(uint256 _landId) external onlyLandInspector {
        require(_landId > 0 && _landId <= landCounter, "Invalid land ID");
        require(!lands[_landId].isVerified, "Land already verified");
        
        lands[_landId].isVerified = true;
        
        emit LandVerified(_landId, block.timestamp);
    }
    
    // Land Transfer Functions
    function requestLandTransfer(uint256 _landId) external onlyVerifiedUser {
        require(_landId > 0 && _landId <= landCounter, "Invalid land ID");
        require(lands[_landId].isVerified, "Land not verified by inspector");
        require(lands[_landId].isForSale, "Land is not for sale");
        require(lands[_landId].currentOwner != msg.sender, "Cannot request your own land");
        require(lands[_landId].currentOwner != address(0), "Invalid owner");
        
        requestCounter++;
        
        landTransferRequests[requestCounter] = LandTransferRequest({
            requestId: requestCounter,
            landId: _landId,
            seller: lands[_landId].currentOwner,
            buyer: msg.sender,
            price: lands[_landId].price,
            isApprovedBySeller: false,
            isApprovedByLandInspector: false,
            isPaymentCompleted: false,
            isCompleted: false,
            requestDate: block.timestamp
        });
        
        userRequests[msg.sender].push(requestCounter);
        
        emit LandTransferRequested(requestCounter, _landId, msg.sender, block.timestamp);
    }
    
    function approveLandRequest(uint256 _requestId) external {
        require(_requestId > 0 && _requestId <= requestCounter, "Invalid request ID");
        LandTransferRequest storage request = landTransferRequests[_requestId];
        
        require(msg.sender == request.seller, "Only seller can approve");
        require(!request.isCompleted, "Request already completed");
        
        request.isApprovedBySeller = true;
        
        emit LandTransferApproved(_requestId, block.timestamp);
    }
    
    function completePayment(uint256 _requestId) external payable {
        require(_requestId > 0 && _requestId <= requestCounter, "Invalid request ID");
        LandTransferRequest storage request = landTransferRequests[_requestId];
        
        require(msg.sender == request.buyer, "Only buyer can make payment");
        require(request.isApprovedBySeller, "Request not approved by seller");
        require(!request.isPaymentCompleted, "Payment already completed");
        require(msg.value >= request.price, "Insufficient payment amount");
        
        // Transfer payment to seller
        payable(request.seller).transfer(msg.value);
        request.isPaymentCompleted = true;
        
        emit PaymentCompleted(_requestId, block.timestamp);
    }
    
    function transferOwnership(uint256 _requestId) external onlyLandInspector {
        require(_requestId > 0 && _requestId <= requestCounter, "Invalid request ID");
        LandTransferRequest storage request = landTransferRequests[_requestId];
        
        require(request.isApprovedBySeller, "Seller approval required");
        require(request.isPaymentCompleted, "Payment not completed");
        require(!request.isCompleted, "Request already completed");
        
        Land storage land = lands[request.landId];
        
        // Update land ownership
        land.previousOwner = land.currentOwner;
        land.currentOwner = payable(request.buyer);
        land.isForSale = false;
        land.ownershipHistory.push(request.requestId);
        
        // Update request status
        request.isApprovedByLandInspector = true;
        request.isCompleted = true;
        
        // Update user lands
        // Remove from seller's lands
        uint256[] storage sellerLands = userLands[request.seller];
        for (uint256 i = 0; i < sellerLands.length; i++) {
            if (sellerLands[i] == request.landId) {
                sellerLands[i] = sellerLands[sellerLands.length - 1];
                sellerLands.pop();
                break;
            }
        }
        
        // Add to buyer's lands
        userLands[request.buyer].push(request.landId);
        
        emit OwnershipTransferred(request.landId, request.seller, request.buyer, block.timestamp);
    }
    
    // Getters and View Functions
    function getUserProfile(address _userAddress) external view returns (
        string memory name,
        string memory email,
        string memory phone,
        string memory aadharNumber,
        bool isVerified,
        uint256 registrationDate,
        uint256 landCount
    ) {
        User memory user = users[_userAddress];
        return (
            user.name,
            user.email,
            user.phone,
            user.aadharNumber,
            user.isVerified,
            user.registrationDate,
            userLands[_userAddress].length
        );
    }
    
    function getLandDetails(uint256 _landId) external view returns (
        uint256 landId,
        string memory title,
        string memory description,
        string memory location,
        uint256 area,
        uint256 price,
        address currentOwner,
        address previousOwner,
        bool isVerified,
        bool isForSale,
        string memory documentHash,
        string memory imageHash,
        uint256 registrationDate
    ) {
        Land memory land = lands[_landId];
        return (
            land.landId,
            land.title,
            land.description,
            land.location,
            land.area,
            land.price,
            land.currentOwner,
            land.previousOwner,
            land.isVerified,
            land.isForSale,
            land.documentHash,
            land.imageHash,
            land.registrationDate
        );
    }
    
    function getTransferRequest(uint256 _requestId) external view returns (
        uint256 requestId,
        uint256 landId,
        address seller,
        address buyer,
        uint256 price,
        bool isApprovedBySeller,
        bool isApprovedByLandInspector,
        bool isPaymentCompleted,
        bool isCompleted,
        uint256 requestDate
    ) {
        LandTransferRequest memory request = landTransferRequests[_requestId];
        return (
            request.requestId,
            request.landId,
            request.seller,
            request.buyer,
            request.price,
            request.isApprovedBySeller,
            request.isApprovedByLandInspector,
            request.isPaymentCompleted,
            request.isCompleted,
            request.requestDate
        );
    }
    
    function getUserLands(address _userAddress) external view returns (uint256[] memory) {
        return userLands[_userAddress];
    }
    
    function getAllLands() external view returns (uint256[] memory) {
        uint256[] memory allLands = new uint256[](landCounter);
        for (uint256 i = 1; i <= landCounter; i++) {
            allLands[i-1] = i;
        }
        return allLands;
    }
    
    function getAvailableLands() external view returns (uint256[] memory) {
        uint256 count = 0;
        for (uint256 i = 1; i <= landCounter; i++) {
            if (lands[i].isForSale && lands[i].isVerified) {
                count++;
            }
        }
        
        uint256[] memory availableLands = new uint256[](count);
        uint256 index = 0;
        for (uint256 i = 1; i <= landCounter; i++) {
            if (lands[i].isForSale && lands[i].isVerified) {
                availableLands[index] = i;
                index++;
            }
        }
        return availableLands;
    }
    
    function getPendingRequests() external view returns (uint256[] memory) {
        uint256 count = 0;
        for (uint256 i = 1; i <= requestCounter; i++) {
            if (!landTransferRequests[i].isCompleted) {
                count++;
            }
        }
        
        uint256[] memory pendingRequests = new uint256[](count);
        uint256 index = 0;
        for (uint256 i = 1; i <= requestCounter; i++) {
            if (!landTransferRequests[i].isCompleted) {
                pendingRequests[index] = i;
                index++;
            }
        }
        return pendingRequests;
    }
    
    // Function to check if user is registered
    function isUserRegistered(address _userAddress) external view returns (bool) {
        return users[_userAddress].isRegistered;
    }
    
    // Function to check if user is verified
    function isUserVerified(address _userAddress) external view returns (bool) {
        return users[_userAddress].isVerified;
    }
}