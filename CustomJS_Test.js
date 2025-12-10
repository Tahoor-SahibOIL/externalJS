define([
	"dojo/_base/declare",
	"dojo/dom-class",
	"dojo/dom-style",
	"dojo/dom-attr",
	"dojo/request",
	"dojo/request/xhr",
	"icm/model/properties/controller/ControllerManager",
	"ecm/widget/dialog/BaseDialog",
	"ecm/widget/dialog/ConfirmationDialog",
	'ecm/model/SearchQuery',
	"ecm/model/ResultSet"
], function (declare, domClass, domStyle, domAttr, request, xhr, ControllerManager, BaseDialog, ConfirmationDialog, SearchQuery, ResultSet) {
	return declare("ecm.externalJS.CustomJS", [], {
		serverBase: window.location.protocol + "\/\/" + window.location.host,
		domainName: "kgoc.com",
		directoryName: "dc=kgoc,dc=com",
		notificationConfig: [
			{
				EmailType: "Memo", EmailSubject: "Barwa CMS Notification", TemplateName: "CorrespondenceNotificationEmailTemplate.vm", Value: [
					{ Key: "KGOC_CorrespondenceReferenceNumber", Display: "Reference Number", Type: "Value" },
					{ Key: "KGOC_Type", Display: "Type", Type: "Value" },
					{ Key: "KGOC_CorrespondenceDate", Display: "Issuance Date", Type: "Date" },
					{ Key: "KGOC_CorrespondenceSubject", Display: "Subject", Type: "Value" },
					{ Key: "KGOC_CorrespondenceSubsubject", Display: "Sub-Subject", Type: "Value" }
				]
			},
			{
				EmailType: "Letter", EmailSubject: "Barwa CMS Notification", TemplateName: "CorrespondenceNotificationEmailTemplate.vm", Value: [
					{ Key: "KGOC_CorrespondenceReferenceNumber", Display: "Reference Number", Type: "Value" },
					{ Key: "KGOC_Type", Display: "Type", Type: "Value" },
					{ Key: "KGOC_SentTo", Display: "Entity", Type: "Value" },
					{ Key: "KGOC_CorrespondenceDate", Display: "Issuance Date", Type: "Date" },
					{ Key: "KGOC_CorrespondenceSubject", Display: "Subject", Type: "Value" },
					{ Key: "KGOC_CorrespondenceSubsubject", Display: "Sub-Subject", Type: "Value" }
				]
			},
			{
				EmailType: "Tender_Review", EmailSubject: "WJO Tender Review Process Notification", TemplateName: "ProcessNotificationEmailTemplate.vm", Value: [
					{ Key: "APPR_TenderNumber", Display: "Tender Number", Type: "Value" },
					{ Key: "APPR_TenderTitle", Display: "Tender Title", Type: "Value" },
					{ Key: "APPR_TypeofTender", Display: "Type of Tender", Type: "Value" },
					{ Key: "APPR_MethodofTender", Display: "Method of Tender", Type: "Value" }
				]
			},
			{
				EmailType: "Tendering_Purchasing", EmailSubject: "Tendering and Purchasing Process Notification", TemplateName: "ProcessNotificationEmailTemplate.vm", Value: [
					{ Key: "PURCH_PROCESSTYPE", Display: "Purchasing Process Type", Type: "Value" },
					{ Key: "PURCH_tenderTitle", Display: "Tender Title", Type: "Value" },
					{ Key: "PURCH_CRID", Display: "CR Id", Type: "Value" },
					{ Key: "PURCH_PRID", Display: "PR Id", Type: "Value" },
					{ Key: "PURCH_controllingTeam", Display: "Controlling Team", Type: "Value" }
				]
			}
		],
		actionMessageConfig: [
			{ Action: "Approve", ActionDesc: "Approved", ActionMessage: "Approved by {0}." },
			{ Action: "Endorse", ActionDesc: "Endorsed", ActionMessage: "Endorsed by {0}." },
			{ Action: "Forward", ActionDesc: "Forwarded", ActionMessage: "Forwarded to {0} by {1}. Message: {2}." },
			{ Action: "Amend Request", ActionDesc: "Assigned", ActionMessage: "Assigned to {0} by {1} to modify the request. Reason: {2}." },
			{ Action: "Assign", ActionDesc: "Assigned", ActionMessage: "Assigned to {0} by {1}." },
			{ Action: "Return", ActionDesc: "Returned", ActionMessage: "Returned by {0}. Message: {1}" },
			{ Action: "Reject", ActionDesc: "Rejected", ActionMessage: "Rejected by {0}. Message: {1}" },
			{ Action: "Abort", ActionDesc: "Aborted", ActionMessage: "Aborted by {0}. Reason: {1}" },
			{ Action: "Amend", ActionDesc: "Amended", ActionMessage: "Amended by {0}." },
			{ Action: "Submit", ActionDesc: "Submitted", ActionMessage: "Submitted by {0}." }
		],
		reportURL: "http://kg-v-ast-cog:9300/bi/?perspective=home",
		confirmMessage: function (workItemResponse, callback) {
			var dialogbox = new ConfirmationDialog({
				title: "Confirmation",
				cancelButtonLabel: "No",
				text: "Are you sure you want to " + workItemResponse + "?",
				onExecute: function () {
					callback("Yes");
				},
				onCancel: function () {
					callback("No");
				}
			});
			dialogbox.setSize(350, 250);
			dialogbox.show();
		},
		getActionMessage: function (stepName, action, values) {
			var actionConfig = this.actionMessageConfig.filter(function (x) { return x.Action === action; });
			var infoMessage = "";
			if (actionConfig.length > 0) {
				infoMessage = actionConfig[0].ActionMessage;
				for (var i = 0; i < values.length; i++) {
					infoMessage = infoMessage.replace(new RegExp('\\{' + i + '\\}', 'gm'), values[i]);
				}
				infoMessage = stepName + " - " + infoMessage;
			}
			else {
				infoMessage = stepName + " - " + action + " by " + ecm.model.desktop.userDisplayName + ". " + values.join(". ");
			}

			return infoMessage;
		},
		addCommentsToCase: function (currentCase, rolename, selectedResponse) {
			var historyText = "";
			if (selectedResponse === "Approve" || selectedResponse === "Complete" || selectedResponse === "Endorse" || selectedResponse === "Initiate" || selectedResponse === "Acknowledge" || selectedResponse === "Create") {
				historyText = selectedResponse + "d By " + rolename;
			} else if (selectedResponse === "Reject" || selectedResponse === "Return" || selectedResponse === "Accept" || selectedResponse === "Assign" || selectedResponse === "Re-Assign" || selectedResponse === "Publish") {
				historyText = selectedResponse + "ed By " + rolename;
			} else if (selectedResponse === "Submit") {
				historyText = selectedResponse + "ted By " + rolename;
			} else if (selectedResponse === "Cancel") {
				historyText = selectedResponse + "led By " + rolename;
			} else if (selectedResponse === "Send") {
				historyText = "Sent By " + rolename;
			} else if (selectedResponse === "Reply") {
				historyText = "Replied By " + rolename;
			} else {
				historyText = selectedResponse + " By " + rolename;
			}
			currentCase.addCaseComment(101, historyText, function onReady() {
				console.log("comment was set!");
			}, function onFailure() {
				console.log("could not create case comment")
			}, true);
		},

		updateStatusAndLocation: function (currentCase, strStatus, strLocation) {
			var editable = currentCase.createEditable();
			var propsController = ControllerManager.bind(editable);
			propsController.beginChangeSet();
			var currentStatus = propsController.getPropertyController("CurrentStatus");
			var currentLocation = propsController.getPropertyController("CurrentLocation");

			if (currentStatus) {
				currentStatus.set("value", strStatus);
			}

			if (currentLocation) {
				currentLocation.set("value", strLocation);
			}

			propsController.endChangeSet();
			editable.save();
			ControllerManager.unbind(editable);
		},

		handleJsonSpecialChars: function (myText) {
			if (myText !== null) {
				myText = myText.replace(/[\’\‘]/g, "'");
				myText = myText.replace(/[\–]/g, "-");
				myText = myText.replace(/[\“\”]/g, "\"");
			}
			return myText;
		},

		getDelegatedUser: function (aliasName) {
			var requestData = {
				userName: aliasName
			};
			var delegateInfo;

			xhr(this.serverBase + "/KGOCServices/isUserDelegated", {
				data: JSON.stringify(requestData),
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'POST',
				handleAs: 'json'
			}).then(function (response) {
				delegateInfo = response;
			}, function (err) {
				console.log("Error", err);
				delegateInfo = { IsDelegated: false };
			}, function (evt) {
				console.log("evt", evt);
			});

			return delegateInfo;
		},

		getSecretariesByDepartment: function (departmentCode) {
			var deptInfo = window.KGOCDepartments.filter(function (x) { return x.DepartmentCode === departmentCode; });
			if (deptInfo !== null && deptInfo.length > 0) {
				return deptInfo[0].DepartmentSecretary;
			}
			else {
				return [];
			}
		},

		getSecretariesByManagers: function (aliasName) {
			var deptInfo = window.KGOCDepartments.filter(function (x) { return x.DepartmentHeadInfo.value.toLowerCase() === aliasName.toLowerCase(); });
			if (deptInfo !== null && deptInfo.length > 0) {
				return deptInfo[0].DepartmentSecretary;
			}
			else {
				return [];
			}
		},

		getMembersByDepartment: function (departmentCode) {
			var deptInfo = window.KGOCDepartments.filter(function (x) { return x.DepartmentCode === departmentCode; })[0];
			var members;
			if (deptInfo.DepartmentType === "DR" && (departmentCode === "CEO" || departmentCode === "JO")) { // Hard Coded for Acting CEO
				members = window.KGOCUsers;
			}
			else if (deptInfo.DepartmentType === "DR") {
				members = window.KGOCUsers.filter(function (x) { return x.directorate === departmentCode; });
			}
			else if (deptInfo.DepartmentType === "GR") {
				members = window.KGOCUsers.filter(function (x) { return x.group === departmentCode; });
			}
			else {
				members = window.KGOCUsers.filter(function (x) { return x.team === departmentCode; });
			}
			return members;
		},

		checkSecretary: function (userId, departmentCode) {
			var deptInfo = window.KGOCDepartments.filter(function (x) { return x.DepartmentCode === departmentCode; });
			if (deptInfo !== null && deptInfo.length > 0) {
				if (deptInfo[0].DepartmentSecretary !== null && deptInfo[0].DepartmentSecretary.findIndex(x => x.toLowerCase() === userId.toLowerCase()) >= 0) {
					return true;
				}
			}
			return false;
		},

		getHierarchyPathByDepartment: function (departmentCode) {
			var hierarchyPath = "";

			var deptInfo = window.KGOCDepartments.filter(function (x) { return x.DepartmentCode === departmentCode; })[0];
			if (deptInfo.DepartmentType === "TM") {
				var teamInfo = window.KGOCTeams.filter(function (x) { return x.TeamCode === departmentCode; })[0];
				var groupInfo = window.KGOCGroups.filter(function (x) { return x.GroupCode === teamInfo.GroupCode; })[0];
				var dirInfo = window.KGOCDirectorates.filter(function (x) { return x.DirectorateCode === teamInfo.DirectorateCode; })[0];
				hierarchyPath = "/" + dirInfo.DirectorateName + "/" + groupInfo.GroupName + " Group" + "/" + teamInfo.TeamName + " Team";
			}
			else if (deptInfo.DepartmentType === "GR") {
				var groupInfo = window.KGOCGroups.filter(function (x) { return x.GroupCode === departmentCode; })[0];
				var dirInfo = window.KGOCDirectorates.filter(function (x) { return x.DirectorateCode === groupInfo.DirectorateCode; })[0];
				hierarchyPath = "/" + dirInfo.DirectorateName + "/" + groupInfo.GroupName + " Group";
			}
			else {
				hierarchyPath = "/" + deptInfo.DepartmentName
			}
			return hierarchyPath;
		},

		getWorkflowUser(repId, userName) {
			var taskUser = [];

			ecm.model.Request.invokeService("findUsers", "p8", {
				repositoryId: repId,
				directoryName: this.directoryName,
				searchString: userName,
				searchType: "1",
				searchAttribute: "1",
				sortType: "2",
				maxResult: "1"
			}, function (response) {
				//console.log("After response", response);
				taskUser = taskUser.concat(response.items);
			}, false, true, null, null);

			return taskUser;
		},

		processDiscretionaryTask(data, silent = false) {
			var retValue;
			xhr(this.serverBase + "/KGOCServices/processDiscTask", {
				data: JSON.stringify(data),
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'POST',
				handleAs: 'json'
			}).then(function (response) {
				retValue = response.Success;
				if (!silent) {
					var dialog = new BaseDialog({
						title: retValue === true ? "Information" : "Error"
					});
					dialog.setMessage(response.Message, retValue === true ? "info" : "error");

					dialog.setWidth(500);
					dialog.show();
				}
			}, function (err) {
				console.log("Error", err);
				retValue = false;
			}, function (evt) {
				console.log("evt", evt);
			});

			return retValue;
		},

		processRosterWorkItem(data, silent = false) {
			var retValue;
			xhr(this.serverBase + "/KGOCServices/processRosterWorkItem", {
				data: JSON.stringify(data),
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'POST',
				handleAs: 'json'
			}).then(function (response) {
				retValue = response.Success;
				if (!silent) {
					var dialog = new BaseDialog({
						title: retValue === true ? "Information" : "Error"
					});
					dialog.setMessage(response.Message, retValue === true ? "info" : "error");

					dialog.setWidth(500);
					dialog.show();
				}
			}, function (err) {
				console.log("Error", err);
				retValue = false;
			}, function (evt) {
				console.log("evt", evt);
			});

			return retValue;
		},

		assignRosterWorkItem(data, silent = false) {
			var retValue;
			xhr(this.serverBase + "/KGOCServices/assignRosterWorkItem", {
				data: JSON.stringify(data),
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'POST',
				handleAs: 'json'
			}).then(function (response) {
				retValue = response.Success;
				if (!silent) {
					var dialog = new BaseDialog({
						title: retValue === true ? "Information" : "Error"
					});
					dialog.setMessage(response.Message, retValue === true ? "info" : "error");

					dialog.setWidth(500);
					dialog.show();
				}
			}, function (err) {
				console.log("Error", err);
				retValue = false;
			}, function (evt) {
				console.log("evt", evt);
			});

			return retValue;
		},

		setCMSDocumentSecurity(caseId) {
			xhr(this.serverBase + "/KGOCServices/setCMSDocumentSecurity?caseId=" + caseId + "&cache=" + (Math.random() * 1000000), {
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'GET',
				handleAs: 'json'
			}).then(function (response) {
				console.log("Response:", response.Message);
			}, function (err) {
				console.log("Error", err);
			}, function (evt) {
				console.log("evt", evt);
			});
		},

		getK2KSites: function () {
			var choicelist = [];

			xhr(this.serverBase + "/KGOCServices/getK2KSites?cache=" + (Math.random() * 1000000), {
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'GET',
				handleAs: 'json'
			}).then(function (response) {
				choicelist = response;
			}, function (err) {
				choicelist.push({ label: "NA", value: "NA" });
			}, function (evt) {
				console.log("evt", evt);
			});

			return choicelist;
		},

		getG2Gsites: function () {
			var choicelist = [];

			//choicelist.push({label: "G2G Service not Available currently", value: "NA"});
			xhr(this.serverBase + "/KGOCServices/getG2Gsites?cache=" + (Math.random() * 1000000), {
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'GET',
				handleAs: 'json'
			}).then(function (response) {
				var result = response.Envelope.Body.GetSitesListResponse.GetSitesListResult.diffgram.NewDataSet.Table;
				for (var i = 0; i < result.length; i++) {
					choicelist.push({ label: result[i].G2GSiteNameAr, value: result[i].G2GSiteID });
				}
			}, function (err) {
				choicelist.push({ label: "NA", value: "NA" });
			}, function (evt) {
				console.log("evt", evt);
			});

			return choicelist;
		},

		returnWrongDocK2K(actionId, remarks) {
			var data = { ActionId: actionId, Remarks: remarks }
			var retValue;
			xhr(this.serverBase + "/KGOCServices/returnWrongDocK2K", {
				data: JSON.stringify(data),
				sync: true,
				preventCache: true,
				headers: { "Content-Type": "application/json; charset=UTF-8" },
				method: 'POST',
				handleAs: 'json'
			}).then(function (response) {
				retValue = response.Success;
				var dialog = new BaseDialog({
					title: retValue === true ? "Information" : "Error"
				});
				dialog.setMessage(response.Message, retValue === true ? "info" : "error");

				dialog.setWidth(500);
				dialog.show();
			}, function (err) {
				retValue = false;
			}, null);

			return retValue;
		},

		getEmailProperties: function (editable, emailType) {
			var properties = [];
			var emailConfig = this.notificationConfig.filter(function (x) { return x.EmailType === emailType; });
			var propertyConfig = emailConfig[0].Value;

			for (var i = 0; i < propertyConfig.length; i++) {
				if (editable.getProperty("F_CaseFolder", propertyConfig[i].Key) !== null) {
					var value = editable.getProperty("F_CaseFolder", propertyConfig[i].Key).value;
					if (propertyConfig[i].Type === "Date" && value !== null) {
						value = value.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '-')
					}
					else if (propertyConfig[i].Type === "User") {
						var user = window.KGOCUsers.filter(function (x) { return x.value.toLowerCase() === value.toLowerCase(); });
						if (user.length > 0) {
							value = user[0].name;
						}
					}
					if (value !== null && value !== "") {
						properties.push({ Key: propertyConfig[i].Display, Value: value });
					}
				}
			}
			return properties;
		},

		getLinkedCases: function (wiEditable, solution) {
			// Handle Linked Cases
			var reference = wiEditable.getProperty("F_CaseFolder", "KGOC_CorrespondenceReferenceNumber").value;
			var masterRef = null;
			var solutionGUID = solution.solutionFolderId;
			
			try {
				masterRef = wiEditable.getProperty("F_CaseFolder", "KGOC_MasterReferenceNumber").value;

				if (masterRef) {
					// If masterRef is not null, undefined, or an empty string, show the Linked Cases section

					// Define a single search query for all relevant cases
					var searchQuery = new SearchQuery({
						"pageSize": 100,
						"query":
							"SELECT [ClassDescription], [CmAcmCaseIdentifier], [CmAcmCaseState], [CmAcmParentSolution], [DateCreated], [KGOC_ControllingTeam], [KGOC_CorrespondenceDate]," +
							"[KGOC_CorrespondenceReferenceNumber], [KGOC_MasterReferenceNumber],[KGOC_CorrespondenceSubject],  [KGOC_Type], [KGOC_ReceivingTeams], [KGOC_ReceiverName], [CurrentStatus] " +
							"FROM [CmAcmCaseFolder] " +
							"WHERE [CmAcmParentSolution] = Object(" + solutionGUID + ") AND [CurrentStatus] LIKE '%Sent%' AND ([KGOC_CorrespondenceReferenceNumber] = '" + masterRef + "' " +
							"OR [KGOC_MasterReferenceNumber] = '" + masterRef + "')",
						"retrieveAllVersions": false,
						"retrieveLatestVersion": true,
						"repository": solution.targetObjectStore,
						"resultsDisplay": {
							"columns": ["KGOC_CorrespondenceReferenceNumber", "KGOC_CorrespondenceSubject", "KGOC_CorrespondenceDate", "KGOC_ControllingTeam", "KGOC_Type", "KGOC_ReceivingTeams", "KGOC_ReceiverName"],
							"honorNameProperty": true
						}
					});

					// Execute the search query
					searchQuery.search(function (results) {
						if (results !== null && results.items.length > 1) {
							var dropdownContainer = document.querySelector("#mainLinked_" + wiEditable.id);
							dropdownContainer.style.display = "block";
							// dropdownContainer.id = "linkedCasesTable_" + wiEditable.id;
							var returnedResults = results.items;
							console.log("Filtered Search Results: ", returnedResults);

							// Get the table body element
							var tableBody = document.querySelector("#detailsTable_" + wiEditable.id + " tbody");


							// Clear any existing rows in the table body
							tableBody.innerHTML = "";

							// Filter out the current page's reference from the results
							returnedResults = returnedResults.filter(function (result) {
								return result.attributes.KGOC_CorrespondenceReferenceNumber !== reference;
							});

							// Populate the table with filtered results
							for (var i = 0; i < returnedResults.length; i++) {
								var selectedResult = returnedResults[i];

								// Extract the required part of the Id
								var fullId = selectedResult.id;
								var extractedId = fullId.split(',')[2]; // This will extract the third part of the string, which is the GUID

								// Format the date to only show the date part
								var rawDate = selectedResult.attributes.KGOC_CorrespondenceDate;
								var formattedDate = new Date(rawDate).toLocaleDateString(); // formats the date to a readable string

								// Create a new row
								var row = document.createElement("tr");
								var osName = selectedResult.objectStore.displayName;

								// Create and append the reference cell with a hyperlink
								var referenceCell = document.createElement("td");
								var referenceLink = document.createElement("a");
								referenceLink.href = "/navigator/?desktop=baw&feature=Cases&tos=" + osName + "&solution=KGOC&caseGUID=" + extractedId;
								referenceLink.target = "_blank"; // Opens link in a new tab
								referenceLink.innerText = selectedResult.attributes.KGOC_CorrespondenceReferenceNumber;
								referenceLink.style.color = "#E34B4B"; // Optional: Apply link color
								referenceCell.appendChild(referenceLink);
								row.appendChild(referenceCell);

								// Create and append other cells
								var dateCell = document.createElement("td");
								dateCell.innerText = formattedDate;
								row.appendChild(dateCell);

								var subjectCell = document.createElement("td");
								subjectCell.innerText = selectedResult.attributes.KGOC_CorrespondenceSubject;
								row.appendChild(subjectCell);

								var fromCell = document.createElement("td");
								fromCell.innerText = selectedResult.attributes.KGOC_ControllingTeam;
								row.appendChild(fromCell);

								var toCell = document.createElement("td");
								if (selectedResult.attributes.KGOC_ReceivingTeams) {
									// Memo, Incoming Letter will have this value
									toCell.innerText = selectedResult.attributes.KGOC_ReceivingTeams.join(", ");
								} else {
									// For Outgoing Letters
									toCell.innerText = selectedResult.attributes.KGOC_ReceiverName || "n/a";
								}
								row.appendChild(toCell);

								// Append the row to the table body
								tableBody.appendChild(row);
							}
						} else {
							console.log("No results found.");
						}
					}, null, null, null, function (error) {
						console.error("Search failed: ", error);
					});
				}
			} catch (error) {
				console.log("Error while setting Linked Cases: ", error);
			}
		},

		setMasterReference(wiEditable) {

			var masterRef;
			var caseRef = wiEditable.propertiesCollection.KGOC_CorrespondenceReferenceNumber.value;
			var propsController = ControllerManager.bind(wiEditable);

			try {
				masterRef = wiEditable.propertiesCollection.KGOC_MasterReferenceNumber.value;
			} catch (error) {
				console.log("Master Ref Not Set ", error);
			}

			propsController.beginChangeSet();
			if (masterRef) {
				// Use the existing linked references
				propsController.getPropertyController("KGOC_MasterReferenceNumber").set("value", masterRef);
			} else {
				// No existing linked references, add the correspondence reference number
				propsController.getPropertyController("KGOC_MasterReferenceNumber").set("value", caseRef);
			}
			propsController.endChangeSet();
			wiEditable.save();
			ControllerManager.unbind(editable);
		},

		fetchDocumentsRecursively: function (folder, allDocuments, callback, templateFilter = [], folderFilter = []) {
			folder.retrieveFolderContents(false, (contents) => {
				let itemsProcessed = 0;
				let totalItems = contents.items.length;

				if (totalItems === 0) {
					// If there are no items, call the callback immediately
					if (callback) callback();
					return;
				}

				contents.items.forEach((item) => {
					if (item.isFolder()) {
						// Check folder filter
						if (folderFilter.length === 0 || folderFilter.includes(item.name)) {
							this.fetchDocumentsRecursively(item, allDocuments, (subfolderCallback) => {
								itemsProcessed++;
								// Call the callback when all subfolders are processed
								if (itemsProcessed === totalItems) {
									if (callback) callback();
								}
							}, templateFilter, folderFilter);
						} else {
							itemsProcessed++;
							if (itemsProcessed === totalItems) {
								if (callback) callback();
							}
						}
					} else {
						// Check template filter
						if (templateFilter.length === 0 || templateFilter.includes(item.template)) {
							allDocuments.push(item);
						}
						itemsProcessed++;
						// Check if all items processed
						if (itemsProcessed === totalItems) {
							if (callback) callback();
						}
					}
				});
			});
		},

		retrieveDocumentProperties: function (documents, onPropertiesRetrieved) {
			var propertiesPromises = documents.map(function (document) {
				return new Promise(function (resolve, reject) {
					document.retrieveAttributes(function () {
						// Resolve with the document and its attributes
						resolve(document);
					}, false, false, function (error) {
						console.error("Error retrieving document properties:", error);
						reject(error);
					});
				});
			});

			Promise.all(propertiesPromises)
				.then(function (docsWithProperties) {
					onPropertiesRetrieved(docsWithProperties);
				})
				.catch(function (error) {
					console.error("Error retrieving document properties:", error);
				});
		},

		previewDocument: function (doc) {
			var viewer = ecm.widget.dialog.ContentViewerWindow();
			viewer.preview(doc, false);
		},

		downloadDocument: function (doc) {
			var contentUrl = doc.getContentUrl(null, "current");
			var link = document.createElement('a');
			link.href = contentUrl;
			link.download = doc.name;
			link.style.display = 'none';
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
		},

		sendEmailForAction: function (editable, emailType, to, delegated, desktopid, osName, solutionPrefix, queueName, infoMessage = "", wobNumber = "") {
			try {
				var properties = [];
				var toEmailIds = [];
				var ccEmailIds = [];
				// Below 2 lines for testing purpose only
				to = "mparammal";
				delegated = "";
				toEmailIds.push(to + "@" + this.domainName);

				//Logic to get Secretaries and add as Cc
				var department = window.KGOCDepartments.filter(function (x) { return x.DepartmentHeadInfo.value.toLowerCase() === to.toLowerCase(); });
				if (department !== null && department.length > 0) {
					var secreataries = department[0].DepartmentSecretary;
					if (secreataries !== null && secreataries.length > 0) {
						for (var s = 0; s < secreataries.length; s++) {
							ccEmailIds.push(secreataries[s] + "@" + this.domainName);
						}
					}
				}

				//Logic to set delegated User
				if (delegated !== null && delegated !== undefined && delegated !== "") {
					toEmailIds.push(delegated + "@" + this.domainName);
					to = delegated;
				}

				var toUser = window.KGOCUsers.filter(function (x) { return x.value.toLowerCase() === to.toLowerCase(); });
				var emailConfig = this.notificationConfig.filter(function (x) { return x.EmailType === emailType; });

				properties = this.getEmailProperties(editable, emailType);
				properties.push({ Key: "Description", Value: infoMessage });

				if (wobNumber === "") {
					wobNumber = editable.id;
				}

				var internallink = this.serverBase + "/navigator/?desktop=" + desktopid + "&feature=Cases&tos=" + osName + "&solution=" + solutionPrefix + "&queueName=" + queueName + "&wobNum=" + wobNumber;
				//console.log("internallink", internallink);

				var subject = emailConfig[0].EmailSubject;
				var sub = properties.filter(function (x) { return x.Key === "Subject"; });
				if (sub.length > 0) {
					subject = subject + " - " + sub[0].Value;
				}

				var requestData = {
					ToEmailIds: toEmailIds,
					CcEmailIds: ccEmailIds,
					BccEmailIds: [],
					ToDisplayName: toUser[0].name,
					Subject: subject,
					EmailType: emailConfig[0].TemplateName,
					Properties: properties,
					DirectLink: internallink
				};

				xhr(this.serverBase + "/KGOCServices/sendEmailUsingTemplate", {
					data: JSON.stringify(requestData),
					sync: false,
					headers: { "Content-Type": "application/json; charset=UTF-8" },
					method: 'POST',
					handleAs: 'json'
				}).then(function (response) {
					//console.log("response", response);
					if (response.Success) {
						console.log("Success", response.Message);
					} else {
						console.log("Error", response.Message);
					}
					//return response.Success;
				}, function (err) {
					console.log("Error", err);
				}, function (evt) {
					// Handle a progress event from the request if the browser supports XHR2
				});
			} catch (Error) {
				console.log("Error", Error.message);
			}
		},

		sendEmailFromProperties: function (properties, emailType, to, delegated, desktopid, osName, solutionPrefix, queueName, wobNumber) {
			try {
				var toEmailIds = [];
				var ccEmailIds = [];
				// Below 2 lines for testing purpose only
				to = "mparammal";
				delegated = "";
				toEmailIds.push(to + "@" + this.domainName);

				//Logic to get Secretaries and add as Cc
				var department = window.KGOCDepartments.filter(function (x) { return x.DepartmentHeadInfo.value.toLowerCase() === to.toLowerCase(); });
				if (department !== null && department.length > 0) {
					var secreataries = department[0].DepartmentSecretary;
					if (secreataries !== null && secreataries.length > 0) {
						for (var s = 0; s < secreataries.length; s++) {
							ccEmailIds.push(secreataries[s] + "@" + this.domainName);
						}
					}
				}

				//Logic to set delegated User
				if (delegated !== null && delegated !== undefined && delegated !== "") {
					toEmailIds.push(delegated + "@" + this.domainName);
					to = delegated;
				}

				var toUser = window.KGOCUsers.filter(function (x) { return x.value.toLowerCase() === to.toLowerCase(); });

				var internallink = this.serverBase + "/navigator/?desktop=" + desktopid + "&feature=Cases&tos=" + osName + "&solution=" + solutionPrefix + "&queueName=" + queueName + "&wobNum=" + wobNumber;
				var emailConfig = this.notificationConfig.filter(function (x) { return x.EmailType === emailType; });

				var subject = emailConfig[0].EmailSubject;
				var sub = properties.filter(function (x) { return x.Key === "Subject"; });
				if (sub.length > 0) {
					subject = subject + " - " + sub[0].Value;
				}

				var requestData = {
					ToEmailIds: toEmailIds,
					CcEmailIds: ccEmailIds,
					BccEmailIds: [],
					ToDisplayName: toUser[0].name,
					Subject: subject,
					EmailType: emailConfig[0].TemplateName,
					Properties: properties,
					DirectLink: internallink
				};

				xhr(this.serverBase + "/KGOCServices/sendEmailUsingTemplate", {
					data: JSON.stringify(requestData),
					sync: false,
					headers: { "Content-Type": "application/json; charset=UTF-8" },
					method: 'POST',
					handleAs: 'json'
				}).then(function (response) {
					if (response.Success) {
						console.log("Success", response.Message);
					} else {
						console.log("Error", response.Message);
					}
				}, function (err) {
					console.log("Error", err);
				}, function (evt) {
					// Handle a progress event from the request if the browser supports XHR2
				});
			} catch (Error) {
				console.log("Error", Error.message);
			}
		},

		sendCaseInformationEmail: function (caseFolderId, properties, toUserNames, emailSubject, infoMessage, osName, sPrefix, cc = []) {
			var toEmailIds = [];
			var ccEmailIds = [];
			var toNames = "";
			// Below line for testing purpose only
			toUserNames = ["mparammal"];

			var toUsers = window.KGOCUsers.filter(function(x) { return toUserNames.some(un => un.toLowerCase() === x.value.toLowerCase());});
			
			if (toUsers.length > 0) {
				//Logic to identify Cc Users Secretaries and delegated Users
				for (var s = 0; s < toUsers.length; s++) {
					toEmailIds.push(toUsers[s].value + "@" + this.domainName);
					toNames = toNames + (toNames === "" ? toUsers[s].name : ", " + toUsers[s].name);
					//Delegated user add to Cc
					var delInfo = this.getDelegatedUser(toUsers[s].value);
					if(delInfo.IsDelegated) {
						ccEmailIds.push(delInfo.DelegatedAliasName + "@" + this.domainName);
					}

					//Secretaries add to Cc
					if(cc.length === 0) {
						cc = this.getSecretariesByManagers(toUsers[s].value);
					}
					if (cc !== null && cc.length > 0) {
						ccEmailIds = ccEmailIds.concat(cc.map(str => str + "@" + this.domainName));
					}
				}

				var requestData = {
					ToEmailIds: toEmailIds,
					CcEmailIds: ccEmailIds,
					BccEmailIds: [],
					ToDisplayName: toNames,
					Subject: emailSubject,
					InformationMessage: infoMessage,
					EmailType: "InformationEmailTemplate.vm",
					Properties: properties,
					DirectLink: this.serverBase + "/navigator/?desktop=baw&feature=Cases&tos=" + osName + "&solution=" + sPrefix + "&caseGUID=" + caseFolderId
				};

				xhr(this.serverBase + "/KGOCServices/sendInformationEmail", {
					data: JSON.stringify(requestData),
					sync: false,
					headers: { "Content-Type": "application/json; charset=UTF-8" },
					method: 'POST',
					handleAs: 'json'
				}).then(function (response) {
					//console.log("response", response);
					if (response.Success) {
						console.log("Success", response.Message);
					} else {
						console.log("Error", response.Message);
					}
				}, function (err) {
					console.log("Error", err);
				}, function (evt) {
					// Handle a progress event from the request if the browser supports XHR2
				});
			}
		}
	});
});