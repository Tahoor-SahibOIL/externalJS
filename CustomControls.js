define([
	"dojo/_base/declare",
	"dojo/dom-class",
	"dojo/dom-style",
	"dojo/dom-attr",
	"dojo/_base/array",
    "dojo/_base/lang",
    "dojo/store/Memory", 
    "dojo/store/Observable", 
    "dojo/data/ObjectStore",
	"ecm/widget/dialog/BaseDialog", 
    "ecm/widget/dialog/ConfirmationDialog",
    "dijit/form/SimpleTextarea", 
	"dijit/form/NumberSpinner",
	"ecm/widget/FilteringSelect",
	"ecm/widget/MultiValueChoicePane"
], function(declare, domClass, domStyle, domAttr, array, lang, Memory, Observable, DataStore, BaseDialog, ConfirmationDialog, Textarea, NumberSpinner, FilteringSelect, ddlEditor) {
	return declare("ecm.externalJS.CustomControls", [], {
		confirmMessage : function(message, callback){
			var isFirstClick = true;
			var dialogbox = new ConfirmationDialog({title: "Confirmation",
				cancelButtonLabel: "No",
				text: message,
				onExecute: function() {
					if(isFirstClick) {
						isFirstClick = false;
						callback("Yes");
					}
				},
				onCancel : function(){
					callback("No");
				}
			});
			dialogbox.setWidth(500);
			dialogbox.show();
		},

		alertMessage : function(header, message, category = "info"){
			var dialog = new BaseDialog({
			    title: header
			});
			dialog.setMessage(message, category);

			dialog.setWidth(500);
			dialog.show();
		},
		
		returnDialogBox: function(header, introMessage, callback, isMandatory = true, errorMessage = "Please enter the reason") {
            var dialog = new BaseDialog({
			    title: header,
			    style: "width: 500px"
			});
			dialog.setIntroText(introMessage);

			var myArea = new Textarea({name: "reasonTextArea", value: "", style: "width: 450px; resize: none;"}, "reasonTextArea");
			
			dialog.addButton("Ok", lang.hitch(this, function(){
			    var reason = myArea.value;
                if(isMandatory && myArea.value.trim() === ""){
                    dialog.appendSecondaryMessage(errorMessage, "error");
					return false;
		        }
		        else {
					myArea.destroy();
			        dialog.destroy();
                    callback({isReturned: true, returnReason: reason});
		        }
			}),false, true, "AddButton");
			dialog.onCancel = function(){
			    myArea.destroy();
			    dialog.destroy();
			    callback({isReturned: false, returnReason: ""});
			};
			myArea.startup();
			dialog.startup();
			myArea.placeAt(dialog.contentArea);
			dialog.show();
        },

		returnWithDueDialogBox: function(header, introMessage, callback, isMandatory = true, errorMessage = "Please enter the reason") {
            var dialog = new BaseDialog({
			    title: header,
			    style: "width: 500px"
			});
			dialog.setIntroText(introMessage);

			var myArea = new Textarea({name: "reasonTextArea", value: "", style: "width: 450px; resize: none;"}, "reasonTextArea");
			var myDueDays = new NumberSpinner({id: "dueDaySpinner", name: "dueDaySpinner", value: 7, smallDelta: 1, constraints: { min:1, max:99, places:0 }, style: "width: 200px;"}, "dueDaySpinner");
			//var duelabel = dojo.create("label", {for: myDueDays.id, innerHTML:"Due Day(s)", class:"py-2"}, "lblDueDays");
			
			dialog.addButton("Ok", lang.hitch(this, function(){
			    var reason = myArea.value;
				var due1 = myDueDays.value;
                if(isMandatory && myArea.value.trim() === ""){
                    dialog.appendSecondaryMessage(errorMessage, "error");
					return false;
		        }
		        else {
					myArea.destroy();
					//duelabel.destroy();
					myDueDays.destroy();
			        dialog.destroy();
                    callback({isReturned: true, returnReason: reason, dueDays: due1});
		        }
			}),false, true, "AddButton");
			dialog.onCancel = function(){
			    myArea.destroy();
				//duelabel.destroy();
				myDueDays.destroy();
			    dialog.destroy();
			    callback({isReturned: false, returnReason: "", dueDays: 7});
			};
			myArea.startup();
			myDueDays.startup();
			dialog.startup();
			myArea.placeAt(dialog.contentArea);
			dojo.create("label", {for: myDueDays.id, innerHTML:"Due Day(s): ", class:"pt-2", style:"width: 450px;"}, dialog.contentArea);
			myDueDays.placeAt(dialog.contentArea);
			dialog.show();
        },

        assignDialogBox: function(header, introMessage, assigneesList, callback, isMultiple = true) {
            var dialog = new BaseDialog({
			    title: header,
				style: isMultiple ? "width: 600px" : "width: 500px"
			});

            dialog.setIntroText(introMessage);
			var selectionControl;

			if(isMultiple) {
				selectionControl = new ddlEditor({
					allowDuplicateValues: false,
					hideAvailableOnAdd: true,
					availableData: { displayName: "Assignees", choices: assigneesList },
					searchAttr: "searchAttr",
					hasSorting: false,
					isTree: false
				});
				selectionControl.onShow();
			}
			else {
				var memoryStore = new Memory({
					idProperty: "value",
					data: assigneesList
				});

				selectionControl = new FilteringSelect({
					id: "selectAssignee",
					store: memoryStore,
					autoComplete: false,
					placeholder: "Select Assignee",
					labelAttr: "displayName",
					searchAttr: "searchAttr",
					highlightMatch: "all",
					queryExpr: "*${0}*",
					style: "width: 100%;",
					fetchProperties: { sort: [{attribute:"isTopLevel",descending: true}, {attribute:"displayName",descending: false}] }
				}, "selectAssignee");
			}

			dialog.addButton("Ok", lang.hitch(this, function(){
				var selAssignees;
				if(isMultiple) {
					selAssignees = [];
					var selectedItems = selectionControl._sloshBucket.getSelectedItems();
					if(selectedItems && selectedItems.length > 0){
						for(var s=0; s < selectedItems.length; s++){ 
							selAssignees.push(selectedItems[s].value);
						}
					}
				}
				else {
					selAssignees = selectionControl.get("value");
				}

				if(selAssignees && selAssignees.length > 0){
		            selectionControl.destroy();
			    	dialog.destroy();
                    callback({isAssigned: true, selectedAssignees: selAssignees});
		        }
		        else {
					dialog.clearSecondaryMessage("error");
					dialog.appendSecondaryMessage(isMultiple ? "You have to select atleast one assignee" : "Please select an assignee", "error");
					return false;
		        }
			}),false, true, "AddButton");
			dialog.onCancel = function(){
			    selectionControl.destroy();
			    dialog.destroy();
			    callback({isAssigned: false, selectedAssignees: []});
			};
			
			dialog.startup();
			selectionControl.placeAt(dialog.contentArea);
			dialog.show();
        },

		returnToAssigneeDialogBox: function(header, introMessage, assigneesList, callback, isMultiple = true, defaultValue = []) {
            var dialog = new BaseDialog({
			    title: header,
				style: "width: 500px"
			});

            dialog.setIntroText(introMessage);
            var memoryStore = new Memory({
				idProperty: "value",
				data: assigneesList
			});

			if(isMultiple) {
				selectionControl = new ddlEditor({
					allowDuplicateValues: false,
					hideAvailableOnAdd: true,
					availableData: { displayName: "Assignees", choices: assigneesList },
					searchAttr: "searchAttr",
					hasSorting: false,
					isTree: false
				});
				selectionControl.onShow();
                if(defaultValue.length > 0){
                    selectionControl.set("value", defaultValue);
                }
			}
			else {
				var selectionControl = new FilteringSelect({
					id: "selectAssignee",
					store: memoryStore,
					autoComplete: false,
					placeholder: "Select Assignee",
					labelAttr: "displayName",
					searchAttr: "searchAttr",
					highlightMatch: "all",
					queryExpr: "*${0}*",
					style: "width: 100%;",
					fetchProperties: { sort: [{attribute:"isTopLevel",descending: true}, {attribute:"displayName",descending: false}] }
				}, "selectAssignee");
                if(defaultValue.length > 0 && defaultValue[0] !== ""){
                    selectionControl.set("value", defaultValue[0]);
                }
			}
			var myArea = new Textarea({name: "reasonTextArea", placeholder: "Message to Assignee (Optional)", value: "", style: "width: 98%; margin-top:20px; resize: none;"}, "reasonTextArea");

			//myArea._setPlaceHolderAttr("Message to Assignee (Optional)");
            dialog.addButton("Ok", lang.hitch(this, function(){
				var selAssignees;
				if(isMultiple) {
					selAssignees = [];
					var selectedItems = selectionControl._sloshBucket.getSelectedItems();
					if(selectedItems && selectedItems.length > 0){
						for(var s=0; s < selectedItems.length; s++){ 
							selAssignees.push(selectedItems[s].value);
						}
					}
				}
				else {
					selAssignees = selectionControl.get("value");
				}
				var reason = myArea.value;
				
				if(selAssignees && selAssignees.length > 0){
		            selectionControl.destroy();
					myArea.destroy();
			    	dialog.destroy();
                    callback({isAssigned: true, selectedAssignees: selAssignees, replyMessage: reason});
		        }
		        else {
					dialog.clearSecondaryMessage("error");
					dialog.appendSecondaryMessage("Please select an assignee", "error");
					return false;
		        }
			}),false, true, "AddButton");
			dialog.onCancel = function(){
			    selectionControl.destroy();
				myArea.destroy();
			    dialog.destroy();
			    callback({isAssigned: false, selectedAssignees: "", replyMessage: ""});
			};
			
			selectionControl.startup();
			myArea.startup();
			dialog.startup();
			selectionControl.placeAt(dialog.contentArea);
			myArea.placeAt(dialog.contentArea);
			dialog.show();
        }
	});
});